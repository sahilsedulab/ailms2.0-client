import { ChartIcon, BarChartIcon } from '../../../components/icons/DashboardIcons';
import { FloatingParticles } from '../../../components/FloatingParticles';

const CollegeReports = () => {
  return (
    <div className="relative space-y-8">
      <FloatingParticles />
      
      {/* Header */}
      <div className="animate-slide-up-fade relative z-10">
        <h2 className="text-4xl font-bold gradient-text mb-2">College Reports</h2>
        <p className="text-gray-400">View and generate college reports</p>
      </div>

      {/* Reports Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 relative z-10">
        {[
          { title: 'Student Report', description: 'Student enrollment and performance', Icon: ChartIcon, gradient: 'from-purple-500 to-pink-500' },
          { title: 'Faculty Report', description: 'Faculty statistics and analytics', Icon: BarChartIcon, gradient: 'from-orange-500 to-red-500' },
          { title: 'Department Report', description: 'Department-wise performance', Icon: ChartIcon, gradient: 'from-blue-500 to-cyan-500' },
          { title: 'Attendance Report', description: 'Student attendance statistics', Icon: BarChartIcon, gradient: 'from-green-500 to-emerald-500' },
          { title: 'Academic Report', description: 'Academic performance metrics', Icon: ChartIcon, gradient: 'from-yellow-500 to-orange-500' },
          { title: 'Annual Report', description: 'Comprehensive annual report', Icon: BarChartIcon, gradient: 'from-indigo-500 to-purple-500' },
        ].map((report, i) => (
          <div
            key={i}
            className="glass-effect rounded-xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-300 animate-bounce-in group cursor-pointer"
            style={{ animationDelay: `${i * 0.1}s` }}
          >
            <div className={`w-12 h-12 bg-gradient-to-r ${report.gradient} rounded-lg flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}>
              <report.Icon className="w-6 h-6 text-white" />
            </div>
            <h3 className="text-lg font-semibold text-white mb-2 group-hover:gradient-text transition-all">{report.title}</h3>
            <p className="text-sm text-gray-400 mb-4">{report.description}</p>
            <button className="w-full px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-sm text-white transition-all">
              Generate Report
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CollegeReports;
