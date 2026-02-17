import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const ProfileManagement = () => {
  const navigate = useNavigate();

  useEffect(() => {
    // Redirect to the main profile page since we handle editing there now
    navigate('/dashboard/profile', { replace: true });
  }, [navigate]);

  return null;
};

export default ProfileManagement;