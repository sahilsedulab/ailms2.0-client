import { useEffect, useState } from 'react';
import { getStudentVivas, joinViva } from '../../../api/vivaApi';
import VivaRoom from '../../../components/vivaroom';
import { Toast } from '../../../components/Toast';

const StudentViva = () => {
  const [vivas, setVivas] = useState<any[]>([]);
  const [activeViva, setActiveViva] = useState<any>(null);
  const [toast, setToast] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadVivas = async () => {
      try {
        const res = await getStudentVivas();
        if (res.success) {
          setVivas(res.data || []);
        } else {
          setToast({ message: res.error || 'Failed to fetch vivas', type: 'error' });
        }
      } catch (err) {
        setToast({ message: 'Error fetching vivas', type: 'error' });
      }
    };

    loadVivas();
    const interval = setInterval(loadVivas, 10000); // Refresh every 10 seconds
    return () => clearInterval(interval);
  }, []);

  const handleJoinViva = async (viva: any) => {
    setLoading(true);
    try {
      console.log('Joining viva:', viva.id);
      const res = await joinViva(viva.id);
      
      console.log('Join viva response:', res);

      if (!res.success) {
        setToast({ message: res.error || 'Failed to join viva', type: 'error' });
        setLoading(false);
        return;
      }

      if (!res.data || !res.data.roomName) {
        console.error('Invalid join response:', res.data);
        setToast({ message: 'Invalid response from server', type: 'error' });
        setLoading(false);
        return;
      }

      setActiveViva({
        id: viva.id,
        roomName: res.data.roomName,
        expiresAt: res.data.expiresAt,
      });
    } catch (error) {
      console.error('Error joining viva:', error);
      setToast({ message: 'Error joining viva', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleEndViva = () => {
    setActiveViva(null);
    // Refresh vivas list
    const loadVivas = async () => {
      const res = await getStudentVivas();
      if (res.success) setVivas(res.data || []);
    };
    loadVivas();
  };

  if (activeViva) {
    return (
      <div className="p-6 bg-white dark:bg-gray-950 min-h-screen">
        {toast && <Toast {...toast} onClose={() => setToast(null)} />}

        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Viva Session</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">Connected to faculty for viva examination</p>
        </div>

        <VivaRoom
          roomId={activeViva.roomName}
          vivaId={activeViva.id}
          role="student"
          durationMinutes={30}
          expiresAt={activeViva.expiresAt}
          onEnd={handleEndViva}
        />
      </div>
    );
  }

  return (
    <div className="p-6 bg-white dark:bg-gray-950 min-h-screen">
      {toast && <Toast {...toast} onClose={() => setToast(null)} />}

      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-8">Viva Sessions</h1>

        {vivas.length === 0 ? (
          <div className="bg-gray-100 dark:bg-gray-800 rounded-2xl p-12 text-center border border-gray-200 dark:border-gray-700">
            <div className="text-6xl mb-4">📭</div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">No Active Vivas</h2>
            <p className="text-gray-600 dark:text-gray-400">
              You don't have any active viva sessions right now. Your faculty will create one when they're ready.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {vivas.map((viva) => {
              const expiresAt = new Date(viva.expiresAt);
              const now = new Date();
              const timeRemaining = Math.max(0, Math.floor((expiresAt.getTime() - now.getTime()) / 1000));
              const minutes = Math.floor(timeRemaining / 60);
              const seconds = timeRemaining % 60;

              return (
                <div
                  key={viva.id}
                  className="bg-gradient-to-br from-gray-100 dark:from-gray-800 to-gray-50 dark:to-gray-900 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700 hover:border-blue-500 dark:hover:border-blue-500 transition"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-xl font-bold text-gray-900 dark:text-white">Viva Session</h3>
                      <p className="text-gray-600 dark:text-gray-400 text-sm mt-1">Room: {viva.roomName}</p>
                    </div>
                    <div className="bg-green-600 text-white px-3 py-1 rounded-full text-sm font-semibold">
                      🟢 Active
                    </div>
                  </div>

                  <div className="space-y-3 mb-6">
                    <div className="flex items-center gap-2 text-gray-700 dark:text-gray-300">
                      <span className="text-lg">📚</span>
                      <span className="text-sm">
                        Subject: <strong>{viva.subject?.name || 'Unknown'}</strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-700 dark:text-gray-300">
                      <span className="text-lg">⏱️</span>
                      <span className="text-sm">
                        Time Remaining: <strong>{minutes}m {seconds}s</strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-700 dark:text-gray-300">
                      <span className="text-lg">👨‍🏫</span>
                      <span className="text-sm">Faculty is waiting for you</span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleJoinViva(viva)}
                    disabled={loading}
                    className="w-full py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-bold rounded-lg transition disabled:opacity-50"
                  >
                    {loading ? '⏳ Joining...' : '📞 Join Viva'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentViva;
