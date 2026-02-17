import { useState } from 'react';
import { SettingsIcon } from '../../../components/icons/DashboardIcons';
import { FloatingParticles } from '../../../components/FloatingParticles';
import AlertModal from '../../../components/AlertModal';
import { Button } from "@/components/ui/button";
import { Save } from "lucide-react";

const UniversitySettings = () => {
  const [settings, setSettings] = useState({
    universityName: '',
    contactEmail: '',
    contactPhone: '',
    address: '',
    website: ''
  });
  const [alertModal, setAlertModal] = useState<{ isOpen: boolean; message: string; type: 'success' | 'error' | 'warning' | 'info' }>({
    isOpen: false,
    message: '',
    type: 'info'
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setAlertModal({
      isOpen: true,
      message: 'Settings saved successfully!',
      type: 'success'
    });
  };

  return (
    <div className="relative space-y-8">
      <FloatingParticles />
      
      {/* Header */}
      <div className="animate-slide-up-fade relative z-10">
        <h2 className="text-4xl font-bold gradient-text mb-2">University Settings</h2>
        <p className="text-gray-400">Configure your university settings</p>
      </div>

      {/* Settings Form */}
      <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade relative z-10">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center animate-scale-pulse">
            <SettingsIcon className="w-6 h-6 text-white" />
          </div>
          <h3 className="text-xl font-bold text-white gradient-text">General Settings</h3>
        </div>

        <form onSubmit={handleSave} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">University Name</label>
              <input
                type="text"
                value={settings.universityName}
                onChange={(e) => setSettings({...settings, universityName: e.target.value})}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-purple-500"
                placeholder="Enter university name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Contact Email</label>
              <input
                type="email"
                value={settings.contactEmail}
                onChange={(e) => setSettings({...settings, contactEmail: e.target.value})}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-purple-500"
                placeholder="contact@university.edu"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Contact Phone</label>
              <input
                type="tel"
                value={settings.contactPhone}
                onChange={(e) => setSettings({...settings, contactPhone: e.target.value})}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-purple-500"
                placeholder="+1234567890"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Website</label>
              <input
                type="url"
                value={settings.website}
                onChange={(e) => setSettings({...settings, website: e.target.value})}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-purple-500"
                placeholder="https://university.edu"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Address</label>
            <textarea
              value={settings.address}
              onChange={(e) => setSettings({...settings, address: e.target.value})}
              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-purple-500"
              placeholder="University address"
              rows={3}
            />
          </div>
          <div className="flex justify-end">
            <Button
              type="submit"
              className="bg-gradient-to-r from-purple-600 to-cyan-600 !text-white hover:opacity-90"
            >
              <Save className="w-4 h-4 mr-2" />
              Save Settings
            </Button>
          </div>
        </form>
      </div>

      <AlertModal
        isOpen={alertModal.isOpen}
        onClose={() => setAlertModal({ ...alertModal, isOpen: false })}
        message={alertModal.message}
        type={alertModal.type}
      />
    </div>
  );
};

export default UniversitySettings;
