import { useState, useEffect } from 'react';
import { SettingsIcon } from '../../../components/icons/DashboardIcons';
import { FloatingParticles } from '../../../components/FloatingParticles';
import { getAIConfiguration, updateAIConfiguration, testAIConfiguration } from '../../../api/aiConfigApi';
import type { AIConfiguration } from '../../../api/aiConfigApi';

const Settings = () => {
  const [config, setConfig] = useState<AIConfiguration | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<string | null>(null);
  
  // Form state
  const [primaryProvider, setPrimaryProvider] = useState<'GEMINI' | 'OLLAMA'>('GEMINI');
  const [geminiModels, setGeminiModels] = useState<string[]>([]);
  const [ollamaModels, setOllamaModels] = useState<string[]>([]);
  
  // New model input state
  const [newGeminiModel, setNewGeminiModel] = useState<string>('');
  const [newOllamaModel, setNewOllamaModel] = useState<string>('');

  // Load configuration on mount
  useEffect(() => {
    loadConfiguration();
  }, []);

  const loadConfiguration = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getAIConfiguration();
      setConfig(data);
      setPrimaryProvider(data.primaryProvider);
      setGeminiModels(data.geminiModels);
      setOllamaModels(data.ollamaModels);
    } catch (err: any) {
      setError(err.message || 'Failed to load configuration');
    } finally {
      setLoading(false);
    }
  };

  // Add model handlers
  const handleAddGeminiModel = () => {
    const trimmed = newGeminiModel.trim();
    if (trimmed && !geminiModels.includes(trimmed)) {
      setGeminiModels([...geminiModels, trimmed]);
      setNewGeminiModel('');
      setError(null);
    } else if (geminiModels.includes(trimmed)) {
      setError('This Gemini model is already in the list');
    }
  };

  const handleRemoveGeminiModel = (index: number) => {
    setGeminiModels(geminiModels.filter((_, i) => i !== index));
  };

  const handleAddOllamaModel = () => {
    const trimmed = newOllamaModel.trim();
    if (trimmed && !ollamaModels.includes(trimmed)) {
      setOllamaModels([...ollamaModels, trimmed]);
      setNewOllamaModel('');
      setError(null);
    } else if (ollamaModels.includes(trimmed)) {
      setError('This Ollama model is already in the list');
    }
  };

  const handleRemoveOllamaModel = (index: number) => {
    setOllamaModels(ollamaModels.filter((_, i) => i !== index));
  };

  // Move model up in priority
  const handleMoveGeminiUp = (index: number) => {
    if (index > 0) {
      const newModels = [...geminiModels];
      [newModels[index - 1], newModels[index]] = [newModels[index], newModels[index - 1]];
      setGeminiModels(newModels);
    }
  };

  const handleMoveGeminiDown = (index: number) => {
    if (index < geminiModels.length - 1) {
      const newModels = [...geminiModels];
      [newModels[index], newModels[index + 1]] = [newModels[index + 1], newModels[index]];
      setGeminiModels(newModels);
    }
  };

  const handleMoveOllamaUp = (index: number) => {
    if (index > 0) {
      const newModels = [...ollamaModels];
      [newModels[index - 1], newModels[index]] = [newModels[index], newModels[index - 1]];
      setOllamaModels(newModels);
    }
  };

  const handleMoveOllamaDown = (index: number) => {
    if (index < ollamaModels.length - 1) {
      const newModels = [...ollamaModels];
      [newModels[index], newModels[index + 1]] = [newModels[index + 1], newModels[index]];
      setOllamaModels(newModels);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError(null);
      setSuccess(null);
      
      // Validate
      if (primaryProvider === 'GEMINI' && geminiModels.length === 0) {
        setError('Please provide at least one Gemini model');
        return;
      }
      if (primaryProvider === 'OLLAMA' && ollamaModels.length === 0) {
        setError('Please provide at least one Ollama model');
        return;
      }
      
      const updatedConfig = await updateAIConfiguration({
        primaryProvider,
        geminiModels: geminiModels.length > 0 ? geminiModels : undefined,
        ollamaModels: ollamaModels.length > 0 ? ollamaModels : undefined,
      });
      
      setConfig(updatedConfig);
      setSuccess('Configuration updated successfully!');
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to update configuration');
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    try {
      setTesting(true);
      setError(null);
      setTestResult(null);
      
      const result = await testAIConfiguration({
        prompt: 'Say "Hello! AI is working correctly." in one sentence.'
      });
      
      if (result.success) {
        setTestResult(`✅ Test successful! Response: "${result.data.response}" (${result.data.durationMs}ms, ${result.data.tokensUsed || 0} tokens)`);
      } else {
        setError('Test failed: ' + result.message);
      }
    } catch (err: any) {
      setError(err.message || 'Test failed');
    } finally {
      setTesting(false);
    }
  };

  if (loading) {
    return (
      <div className="relative space-y-8">
        <FloatingParticles />
        <div className="glass-effect rounded-2xl p-12 text-center relative z-10">
          <div className="animate-spin w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full mx-auto"></div>
          <p className="text-gray-400 mt-4">Loading configuration...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative space-y-8">
      <FloatingParticles />
      
      <div className="relative z-10 animate-slide-up-fade">
        <h2 className="text-4xl font-bold gradient-text mb-2">System Settings</h2>
        <p className="text-gray-400">Configure system-wide settings and AI provider preferences</p>
      </div>

      {/* AI Configuration Section */}
      <div className="glass-effect rounded-2xl p-8 border border-white/10 relative z-10 animate-bounce-in">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 bg-gradient-to-r from-orange-500 to-red-500 rounded-full flex items-center justify-center">
            <SettingsIcon className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-2xl font-bold text-white">AI Provider Configuration</h3>
            <p className="text-gray-400 text-sm">Manage AI model providers and fallback settings</p>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
            <p className="text-red-400 text-sm">❌ {error}</p>
          </div>
        )}

        {/* Success Message */}
        {success && (
          <div className="mb-6 p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
            <p className="text-green-400 text-sm">✅ {success}</p>
          </div>
        )}

        {/* Test Result */}
        {testResult && (
          <div className="mb-6 p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
            <p className="text-blue-400 text-sm">{testResult}</p>
          </div>
        )}

        {/* Primary Provider Selection */}
        <div className="mb-6">
          <label className="block text-white font-semibold mb-3">Primary AI Provider</label>
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => setPrimaryProvider('GEMINI')}
              className={`p-4 rounded-lg border-2 transition-all ${
                primaryProvider === 'GEMINI'
                  ? 'border-orange-500 bg-orange-500/10'
                  : 'border-white/10 bg-white/5 hover:border-white/20'
              }`}
            >
              <div className="text-left">
                <div className="flex items-center gap-2 mb-2">
                  <div className={`w-4 h-4 rounded-full border-2 ${
                    primaryProvider === 'GEMINI' ? 'border-orange-500 bg-orange-500' : 'border-gray-400'
                  }`}>
                    {primaryProvider === 'GEMINI' && (
                      <div className="w-full h-full rounded-full bg-white scale-50"></div>
                    )}
                  </div>
                  <span className="text-white font-bold">Google Gemini</span>
                </div>
                <p className="text-gray-400 text-sm">Google's advanced AI models with file processing</p>
              </div>
            </button>

            <button
              onClick={() => setPrimaryProvider('OLLAMA')}
              className={`p-4 rounded-lg border-2 transition-all ${
                primaryProvider === 'OLLAMA'
                  ? 'border-orange-500 bg-orange-500/10'
                  : 'border-white/10 bg-white/5 hover:border-white/20'
              }`}
            >
              <div className="text-left">
                <div className="flex items-center gap-2 mb-2">
                  <div className={`w-4 h-4 rounded-full border-2 ${
                    primaryProvider === 'OLLAMA' ? 'border-orange-500 bg-orange-500' : 'border-gray-400'
                  }`}>
                    {primaryProvider === 'OLLAMA' && (
                      <div className="w-full h-full rounded-full bg-white scale-50"></div>
                    )}
                  </div>
                  <span className="text-white font-bold">Ollama (Local)</span>
                </div>
                <p className="text-gray-400 text-sm">Self-hosted AI models for privacy and control</p>
              </div>
            </button>
          </div>
          <p className="text-gray-500 text-xs mt-2">
            💡 The system will automatically fallback to the secondary provider if the primary fails
          </p>
        </div>

        {/* Gemini Models */}
        <div className="mb-6">
          <label className="block text-white font-semibold mb-3">
            Gemini Models
            {primaryProvider === 'GEMINI' && <span className="text-orange-500 ml-1">*</span>}
          </label>
          
          {/* Model List */}
          <div className="space-y-2 mb-3">
            {geminiModels.length === 0 ? (
              <div className="p-4 bg-white/5 border border-white/10 rounded-lg text-center">
                <p className="text-gray-400 text-sm">No Gemini models configured</p>
              </div>
            ) : (
              geminiModels.map((model, index) => (
                <div
                  key={index}
                  className="flex items-center gap-2 p-3 bg-white/5 border border-white/10 rounded-lg hover:bg-white/10 transition-colors"
                >
                  {/* Priority Badge */}
                  <div className="flex-shrink-0 w-8 h-8 bg-gradient-to-r from-orange-500 to-red-500 rounded-full flex items-center justify-center text-white font-bold text-sm">
                    {index + 1}
                  </div>
                  
                  {/* Model Name */}
                  <div className="flex-1 text-white font-medium">
                    {model}
                  </div>
                  
                  {/* Priority Controls */}
                  <div className="flex gap-1">
                    <button
                      onClick={() => handleMoveGeminiUp(index)}
                      disabled={index === 0}
                      className="p-1 hover:bg-white/10 rounded disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                      title="Move up (higher priority)"
                    >
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                      </svg>
                    </button>
                    <button
                      onClick={() => handleMoveGeminiDown(index)}
                      disabled={index === geminiModels.length - 1}
                      className="p-1 hover:bg-white/10 rounded disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                      title="Move down (lower priority)"
                    >
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                  </div>
                  
                  {/* Delete Button */}
                  <button
                    onClick={() => handleRemoveGeminiModel(index)}
                    className="p-1 hover:bg-red-500/20 rounded text-red-400 hover:text-red-300 transition-colors"
                    title="Remove model"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))
            )}
          </div>
          
          {/* Add New Model */}
          <div className="flex gap-2">
            <input
              type="text"
              value={newGeminiModel}
              onChange={(e) => setNewGeminiModel(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleAddGeminiModel()}
              placeholder="e.g., gemini-3-flash-preview"
              className="flex-1 px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-orange-500 transition-colors"
            />
            <button
              onClick={handleAddGeminiModel}
              disabled={!newGeminiModel.trim()}
              className="px-4 py-2 bg-gradient-to-r from-orange-500 to-red-500 text-white font-semibold rounded-lg hover:shadow-lg hover:shadow-orange-500/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Add
            </button>
          </div>
          <p className="text-gray-500 text-xs mt-2">
            💡 Models are tried in order from top to bottom (1 = highest priority)
          </p>
        </div>

        {/* Ollama Models */}
        <div className="mb-6">
          <label className="block text-white font-semibold mb-3">
            Ollama Models
            {primaryProvider === 'OLLAMA' && <span className="text-orange-500 ml-1">*</span>}
          </label>
          
          {/* Model List */}
          <div className="space-y-2 mb-3">
            {ollamaModels.length === 0 ? (
              <div className="p-4 bg-white/5 border border-white/10 rounded-lg text-center">
                <p className="text-gray-400 text-sm">No Ollama models configured</p>
              </div>
            ) : (
              ollamaModels.map((model, index) => (
                <div
                  key={index}
                  className="flex items-center gap-2 p-3 bg-white/5 border border-white/10 rounded-lg hover:bg-white/10 transition-colors"
                >
                  {/* Priority Badge */}
                  <div className="flex-shrink-0 w-8 h-8 bg-gradient-to-r from-orange-500 to-red-500 rounded-full flex items-center justify-center text-white font-bold text-sm">
                    {index + 1}
                  </div>
                  
                  {/* Model Name */}
                  <div className="flex-1 text-white font-medium">
                    {model}
                  </div>
                  
                  {/* Priority Controls */}
                  <div className="flex gap-1">
                    <button
                      onClick={() => handleMoveOllamaUp(index)}
                      disabled={index === 0}
                      className="p-1 hover:bg-white/10 rounded disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                      title="Move up (higher priority)"
                    >
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                      </svg>
                    </button>
                    <button
                      onClick={() => handleMoveOllamaDown(index)}
                      disabled={index === ollamaModels.length - 1}
                      className="p-1 hover:bg-white/10 rounded disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                      title="Move down (lower priority)"
                    >
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                  </div>
                  
                  {/* Delete Button */}
                  <button
                    onClick={() => handleRemoveOllamaModel(index)}
                    className="p-1 hover:bg-red-500/20 rounded text-red-400 hover:text-red-300 transition-colors"
                    title="Remove model"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))
            )}
          </div>
          
          {/* Add New Model */}
          <div className="flex gap-2">
            <input
              type="text"
              value={newOllamaModel}
              onChange={(e) => setNewOllamaModel(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleAddOllamaModel()}
              placeholder="e.g., qwen2.5:latest"
              className="flex-1 px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-orange-500 transition-colors"
            />
            <button
              onClick={handleAddOllamaModel}
              disabled={!newOllamaModel.trim()}
              className="px-4 py-2 bg-gradient-to-r from-orange-500 to-red-500 text-white font-semibold rounded-lg hover:shadow-lg hover:shadow-orange-500/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Add
            </button>
          </div>
          <p className="text-gray-500 text-xs mt-2">
            💡 Models are tried in order from top to bottom (1 = highest priority)
          </p>
        </div>

        {/* Current Configuration Info */}
        {config && (
          <div className="mb-6 p-4 bg-white/5 rounded-lg border border-white/10">
            <h4 className="text-white font-semibold mb-2">Current Configuration</h4>
            <div className="space-y-1 text-sm">
              <p className="text-gray-400">
                <span className="text-gray-500">Primary Provider:</span>{' '}
                <span className="text-white font-medium">{config.primaryProvider}</span>
              </p>
              <p className="text-gray-400">
                <span className="text-gray-500">Gemini Models:</span>{' '}
                <span className="text-white">{config.geminiModels.length} configured</span>
              </p>
              <p className="text-gray-400">
                <span className="text-gray-500">Ollama Models:</span>{' '}
                <span className="text-white">{config.ollamaModels.length} configured</span>
              </p>
              <p className="text-gray-400">
                <span className="text-gray-500">Last Updated:</span>{' '}
                <span className="text-white">{new Date(config.updatedAt).toLocaleString()}</span>
              </p>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-4">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 px-6 py-3 bg-gradient-to-r from-orange-500 to-red-500 text-white font-semibold rounded-lg hover:shadow-lg hover:shadow-orange-500/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? (
              <span className="flex items-center justify-center gap-2">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                Saving...
              </span>
            ) : (
              'Save Configuration'
            )}
          </button>

          <button
            onClick={handleTest}
            disabled={testing || saving}
            className="px-6 py-3 bg-white/10 text-white font-semibold rounded-lg hover:bg-white/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed border border-white/20"
          >
            {testing ? (
              <span className="flex items-center justify-center gap-2">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                Testing...
              </span>
            ) : (
              'Test Configuration'
            )}
          </button>

          <button
            onClick={loadConfiguration}
            disabled={loading || saving}
            className="px-6 py-3 bg-white/10 text-white font-semibold rounded-lg hover:bg-white/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed border border-white/20"
          >
            Refresh
          </button>
        </div>

        {/* Info Box */}
        <div className="mt-6 p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
          <h4 className="text-blue-400 font-semibold mb-2">ℹ️ How it works</h4>
          <ul className="text-gray-400 text-sm space-y-1">
            <li>• Add models using the input field and "Add" button</li>
            <li>• Use ↑↓ arrows to change priority order (top = highest priority)</li>
            <li>• Click ✕ to remove a model from the list</li>
            <li>• The system tries models in order from top to bottom</li>
            <li>• If all primary provider models fail, it automatically switches to the secondary provider</li>
            <li>• File operations (PDF, audio) always use Gemini (Gemini-specific feature)</li>
            <li>• Changes take effect immediately after saving</li>
            <li>• Test the configuration to ensure it's working correctly</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default Settings;
