import React, { useEffect, useState } from 'react';
import { apiRequest, checkHealth, getApiBase, getToken, setApiBase, setToken } from './api.js';
import AuthPanel from './components/AuthPanel.jsx';
import InstructorPanel from './components/InstructorPanel.jsx';
import StudentPanel from './components/StudentPanel.jsx';

export default function App() {
  const [apiUrl, setApiUrl] = useState(getApiBase());
  const [health, setHealth] = useState(null);
  const [user, setUser] = useState(null);
  const [notice, setNotice] = useState(null);

  function notify(type, message) {
    setNotice({ type, message });
  }

  async function refreshHealth() {
    try {
      const h = await checkHealth();
      setHealth(h);
    } catch {
      setHealth({ status: 'DOWN' });
    }
  }

  useEffect(() => {
    refreshHealth();
    if (getToken()) {
      apiRequest('/api/v1/auth/me')
        .then((res) => setUser(res.data))
        .catch(() => setToken(''));
    }
  }, []);

  function handleSaveApiUrl() {
    setApiBase(apiUrl);
    refreshHealth();
    notify('info', `Đã chuyển API Base URL sang: ${apiUrl}`);
  }

  function handleLogout() {
    setToken('');
    setUser(null);
    notify('info', 'Đã đăng xuất');
  }

  const dbStatus = health?.components?.db?.status;

  return (
    <div>
      <header className="topbar">
        <div className="brand">
          <span>Mini LMS</span>
          <span className={`badge ${health?.status === 'UP' ? 'green' : 'red'}`}>
            API: {health?.status || '...'}
            {dbStatus ? ` · RDS: ${dbStatus}` : ''}
          </span>
        </div>

        <div className="topbar-right">
          <input
            className="inline-input"
            style={{ background: '#1e293b', color: '#f8fafc', borderColor: '#334155' }}
            value={apiUrl}
            onChange={(e) => setApiUrl(e.target.value)}
            title="Backend API Base URL"
          />
          <button type="button" className="secondary sm" onClick={handleSaveApiUrl}>
            Kết nối
          </button>

          {user && (
            <>
              <span className="badge blue">
                {user.fullName} ({user.role})
              </span>
              <button type="button" className="danger sm" onClick={handleLogout}>
                Đăng xuất
              </button>
            </>
          )}
        </div>
      </header>

      <main className="container">
        {notice && (
          <div className={`alert ${notice.type}`}>
            <span>{notice.message}</span>
            <button type="button" className="outline sm" onClick={() => setNotice(null)}>
              Đóng
            </button>
          </div>
        )}

        {!user ? (
          <AuthPanel onAuthSuccess={setUser} onNotify={notify} />
        ) : user.role === 'INSTRUCTOR' ? (
          <InstructorPanel onNotify={notify} />
        ) : (
          <StudentPanel onNotify={notify} />
        )}
      </main>
    </div>
  );
}
