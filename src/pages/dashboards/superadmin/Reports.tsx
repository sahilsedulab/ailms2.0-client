import { BarChartIcon } from '../../../components/icons/DashboardIcons';
import { FloatingParticles } from '../../../components/FloatingParticles';

const Reports = () => {
  return (
    <div className="relative space-y-8">
      <FloatingParticles />
      
      <div className="relative z-10 animate-slide-up-fade">
        <h2 className="text-4xl font-bold gradient-text mb-2">System Reports</h2>
        <p className="text-gray-400">View comprehensive system analytics and reports</p>
      </div>

      <div className="glass-effect rounded-2xl p-12 border border-white/10 text-center relative z-10 animate-bounce-in">
        <div className="w-20 h-20 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center mx-auto mb-6">
          <BarChartIcon className="w-10 h-10 text-white" />
        </div>
        <h3 className="text-2xl font-bold text-white mb-4">Analytics & Reports</h3>
        <p className="text-gray-400 mb-6">Generate and view detailed reports on system performance, user activity, and more</p>
        <p className="text-sm text-gray-500">Coming soon...</p>
      </div>
    </div>
  );
};

export default Reports;
