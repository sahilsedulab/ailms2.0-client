import React, { useState, useEffect, useRef } from 'react';
import { Chart } from 'react-google-charts';
import { timeTrackingApi, type TimeSpentData } from '../api/timeTrackingApi';
import { useTheme } from '../contexts/ThemeContext';

interface ChartData {
  feature: string;
  timeSpent: number;
  timeSpentFormatted: string;
  color: string;
}

const FEATURE_COLORS: Record<string, string> = {
  AI_STUDY_PLANNER: '#2563EB',        // Blue
  BRAINWAVE_ENTERTAINMENT: '#7C3AED', // Purple
  AI_LEARNING_HUB: '#059669',         // Emerald
  POSTS_FEED: '#D97706',              // Amber
  AI_CHALLENGE_ARENA: '#DC2626',      // Red
  ASSIGNMENT: '#0891B2',              // Cyan
  VIDEOS: '#EA580C',                  // Orange
  STUDY_MATERIAL: '#65A30D',           // Lime
  MY_COURSES: '#4F46E5',               // Indigo
  ATTENDANCE: '#0F766E',               // Teal
  GRADES: '#9333EA',                   // Violet
  SCHEDULE: '#B45309',                 // Brown
  MY_TESTS: '#BE123C',                 // Rose
  MY_PARENTS: '#1D4ED8',               // Deep Blue
  DASHBOARD: '#16A34A',                // Green
  DEFAULT: '#6B7280'                   // Gray
};

const FEATURE_LABELS: Record<string, string> = {
  'AI_STUDY_PLANNER': 'Study Planner',
  'BRAINWAVE_ENTERTAINMENT': 'Brainwave Entertainment',
  'AI_LEARNING_HUB': 'AI Learning Hub',
  'POSTS_FEED': 'Posts Feed',
  'AI_CHALLENGE_ARENA': 'Challenge Arena',
  'ASSIGNMENT': 'Assignments',
  'VIDEOS': 'Videos',
  'STUDY_MATERIAL': 'Study Materials',
  'MY_COURSES': 'My Courses',
  'ATTENDANCE': 'Attendance',
  'GRADES': 'Grades',
  'SCHEDULE': 'Schedule',
  'MY_TESTS': 'My Tests',
  'MY_PARENTS': 'My Parents',
  'DASHBOARD': 'Dashboard',
};

interface TimeSpentChartProps {
  studentId?: string;
}

export const TimeSpentChart: React.FC<TimeSpentChartProps> = ({ studentId }) => {
  const [todayData, setTodayData] = useState<ChartData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const chartRef = useRef<any>(null);

  const { isDarkMode } = useTheme();

  useEffect(() => {
    loadTodayData();
  }, [studentId]);

  const loadTodayData = async () => {
    try {
      setLoading(true);
      setError('');

      const response = studentId 
        ? await timeTrackingApi.getStudentTimeSpent(studentId)
        : await timeTrackingApi.getAllTimeSpent();
      
      if (response.data && Array.isArray(response.data)) {
        const rawData = response.data as TimeSpentData[];
        
        // Filter today's data and group by feature
        const today = new Date().toISOString().split('T')[0];
        const todayEntries = rawData.filter(item => {
          const itemDate = item.trackedDate || new Date().toISOString().split('T')[0];
          return itemDate === today;
        });

        // Group by feature and sum time spent
        const groupedData = todayEntries.reduce((acc, item) => {
          if (!acc[item.feature]) {
            acc[item.feature] = 0;
          }
          acc[item.feature] += item.timeSpent;
          return acc;
        }, {} as Record<string, number>);

        const chartData: ChartData[] = Object.entries(groupedData)
          .filter(([_, timeSpent]) => timeSpent > 0)
          .map(([feature, timeSpent]) => ({
            feature,
            timeSpent,
            timeSpentFormatted: formatTime(timeSpent),
            color: FEATURE_COLORS[feature] || FEATURE_COLORS.DEFAULT
          }));
        
        setTodayData(chartData);
      }
    } catch (err: any) {
      setError('Failed to load time tracking data');
      console.error('Error loading time data:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else if (minutes > 0) {
      return `${minutes}m`;
    } else {
      return `${remainingSeconds}s`;
    }
  };

  // Prepare pie chart data for react-google-charts
  const getPieChartData = () => {
    if (todayData.length === 0) return [];
    
    const data = [
      ['Feature', 'Time Spent (seconds)', { role: 'tooltip', type: 'string' }],
      ...todayData.map(item => [
        FEATURE_LABELS[item.feature] || item.feature,
        item.timeSpent,
        `${FEATURE_LABELS[item.feature] || item.feature}: ${item.timeSpentFormatted}`
      ])
    ];
    
    return data;
  };

  const getPieChartOptions = (isDarkMode: boolean) => {
    const theme = {
      text: isDarkMode ? '#ffffff' : '#111827',
      background: isDarkMode ? 'transparent' : '#ffffff',
      legendText: isDarkMode ? '#e5e7eb' : '#374151',
      tooltipText: '#000000',
    };

    return {
      title: "Today's Activity Distribution",
      titleTextStyle: {
        color: theme.text,
        fontSize: 16,
        bold: true,
      },
      backgroundColor: theme.background,
      legend: {
        textStyle: { color: theme.legendText },
        position: 'right',
        alignment: 'center',
      },
      pieSliceTextStyle: {
        color: theme.text,
        fontSize: 11,
      },
      chartArea: {
        left: 20,
        top: 50,
        width: '70%',
        height: '80%',
      },
      colors: todayData.map(item => item.color),
      pieSliceText: 'percentage',
      is3D: true,
      tooltip: {
        textStyle: { color: theme.tooltipText },
        showColorCode: true,
      },
      // Enable selection with proper highlighting
      selectionMode: 'single',
      focusTarget: 'category',
      // Ensure slices can be selected and highlighted
      pieSliceBorderColor: '#ffffff',
      pieSliceBorderWidth: 1
    };
  };

  const handleChartSelect = () => {
    if (chartRef.current) {
      const chart = chartRef.current.getChart();
      const selection = chart.getSelection();
      
      console.log('Chart selection changed:', selection);
      
      if (selection.length > 0) {
        const selectedRow = selection[0].row;
        if (selection[0].row === null) {
          const columnIndex = selection[0].column;
          chart.setSelection([{ row: columnIndex - 1 }]);
        }
        if (selectedRow !== undefined && todayData[selectedRow]) {
          const selectedFeature = FEATURE_LABELS[todayData[selectedRow].feature] || todayData[selectedRow].feature;
          console.log('Selected feature:', selectedFeature);
          // The chart should automatically highlight the selected slice
        }
      } else {
        console.log('No selection');
      }
    }
  };

  const handleChartReady = () => {
    if (chartRef.current) {
      const chart = chartRef.current.getChart();
      const container = chart.getContainer();
      
      // Wait for chart to be fully rendered
      setTimeout(() => {
        // Find legend text elements
        const allTexts = container.querySelectorAll('text');
        
        Array.from(allTexts).forEach((textElement) => {
          const svgText = textElement as SVGTextElement;
          const textContent = svgText.textContent?.trim();
          
          if (!textContent) return;
          
          // Check if this text matches any of our feature labels
          const dataIndex = todayData.findIndex(item => 
            (FEATURE_LABELS[item.feature] || item.feature) === textContent
          );
          
          if (dataIndex !== -1) {
            // This is a legend text element
            svgText.style.cursor = 'pointer';
            svgText.style.textDecoration = 'underline';
            
            // Create a new element to avoid duplicate listeners
            const newElement = svgText.cloneNode(true) as SVGTextElement;
            svgText.parentNode?.replaceChild(newElement, svgText);
            
            // Add click handler
            newElement.addEventListener('click', (e) => {
              e.preventDefault();
              e.stopPropagation();
              
              console.log('Legend clicked:', textContent, 'Index:', dataIndex);
              
              // Simulate a click on the actual pie slice
              const pieSlices = container.querySelectorAll('path[fill]');
              if (pieSlices[dataIndex]) {
                const sliceElement = pieSlices[dataIndex] as SVGPathElement;
                
                // Create and dispatch a click event on the pie slice
                const clickEvent = new MouseEvent('click', {
                  bubbles: true,
                  cancelable: true,
                  view: window
                });
                
                sliceElement.dispatchEvent(clickEvent);
              }
            });
          }
        });
      }, 500);
    }
  };

  const getTotalTime = () => {
    return todayData.reduce((sum, item) => sum + item.timeSpent, 0);
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md border border-gray-200 dark:border-gray-700">
      {/* Header */}
      <div className="p-6 border-b border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          📊 Today's Time Tracking
        </h3>
      </div>

      {/* Content */}
      <div className="p-6">
        {loading && (
          <div className="flex items-center justify-center h-64">
            <div className="flex items-center gap-3">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
              <span className="text-gray-600 dark:text-gray-400">Loading analytics...</span>
            </div>
          </div>
        )}

        {error && (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="text-red-500 mb-2">⚠️</div>
              <p className="text-red-600 dark:text-red-400">{error}</p>
              <button
                onClick={loadTodayData}
                className="mt-2 text-sm text-blue-600 hover:text-blue-800 underline"
              >
                Try again
              </button>
            </div>
          </div>
        )}

        {!loading && !error && (
          <>
            {todayData.length === 0 ? (
              <div className="flex items-center justify-center h-64">
                <div className="text-center">
                  <div className="text-4xl mb-2">📊</div>
                  <p className="text-gray-500 dark:text-gray-400">No activity today</p>
                </div>
              </div>
            ) : (
              <>
                <Chart
                  chartType="PieChart"
                  data={getPieChartData()}
                  options={getPieChartOptions(isDarkMode)}
                  width="100%"
                  height="400px"
                  chartEvents={[
                    {
                      eventName: 'select',
                      callback: handleChartSelect,
                    },
                    {
                      eventName: 'ready',
                      callback: handleChartReady,
                    }
                  ]}
                  getChartWrapper={(chartWrapper) => {
                    chartRef.current = chartWrapper;
                  }}
                />
                
                {/* Total Time Display */}
                <div className="mt-6 text-center">
                  <div className="inline-flex items-center gap-2 bg-blue-50 dark:bg-blue-900/20 px-4 py-2 rounded-lg">
                    <span className="text-blue-600 dark:text-blue-400 font-medium">
                      Total Time Today:
                    </span>
                    <span className="text-lg font-bold text-blue-700 dark:text-blue-300">
                      {formatTime(getTotalTime())}
                    </span>
                  </div>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
};