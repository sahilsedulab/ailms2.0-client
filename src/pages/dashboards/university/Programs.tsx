import { useEffect, useState } from 'react';
import { getAllDepartments } from '../../../api/organizationApi';
import type { Department } from '../../../api/organizationApi';
import { DepartmentIcon, ChartIcon } from '../../../components/icons/DashboardIcons';
import { FloatingParticles } from '../../../components/FloatingParticles';
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";

const UniversityPrograms = () => {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const universityId = localStorage.getItem('university_id') || '';

  useEffect(() => {
    fetchDepartments();
  }, []);

  const fetchDepartments = async () => {
    setLoading(true);
    const data = await getAllDepartments();
    const filtered = data.filter(d => d.universityId === universityId);
    setDepartments(filtered);
    setLoading(false);
  };

  return (
    <div className="relative space-y-8">
      <FloatingParticles />
      
      {/* Header */}
      <div className="flex items-center justify-between relative z-10">
        <div className="animate-slide-up-fade">
          <h2 className="text-4xl font-bold gradient-text mb-2">Academic Programs</h2>
          <p className="text-gray-400">View all academic programs across your university</p>
        </div>
      </div>

      {/* Programs Grid */}
      <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade relative z-10">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-white flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center animate-scale-pulse">
              <DepartmentIcon className="w-6 h-6 text-white" />
            </div>
            <span className="gradient-text">All Programs ({departments.length})</span>
          </h3>
          <Button
            onClick={fetchDepartments}
            variant="outline"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-400">Loading programs...</p>
          </div>
        ) : departments.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-purple-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <DepartmentIcon className="w-8 h-8 text-purple-400" />
            </div>
            <p className="text-gray-400">No programs found</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {departments.map((dept, i) => (
              <div
                key={dept.id}
                className="glass-effect rounded-xl p-5 border border-white/10 hover:border-purple-500/30 transition-all duration-300 animate-bounce-in group"
                style={{ animationDelay: `${i * 0.05}s` }}
              >
                <div className="flex items-start gap-3 mb-3">
                  <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center flex-shrink-0">
                    <DepartmentIcon className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold text-white group-hover:gradient-text transition-all">{dept.name}</h4>
                    <p className="text-xs text-gray-400">Code: {dept.code}</p>
                  </div>
                </div>
                {dept.description && (
                  <p className="text-xs text-gray-500 mt-2">{dept.description}</p>
                )}
                <div className="flex items-center justify-between pt-3 mt-3 border-t border-white/10">
                  <span className={`px-3 py-1 rounded-lg text-xs font-medium ${
                    dept.isActive
                      ? 'bg-green-500/20 text-green-400'
                      : 'bg-red-500/20 text-red-400'
                  }`}>
                    {dept.isActive ? 'Active' : 'Inactive'}
                  </span>
                  <ChartIcon className="w-4 h-4 text-gray-500" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default UniversityPrograms;
