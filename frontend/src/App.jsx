import React, { useState } from 'react';
import PortfolioHeatmap from './components/PortfolioHeatmap';

const App = () => {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isRegister, setIsRegister] = useState(false);
  const [error, setError] = useState('');

  const handleAuth = (e) => {
    e.preventDefault();
    setError('');
    const endpoint = isRegister ? 'register' : 'login';
    
    fetch(`http://127.0.0.1:8000/api/${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    })
    .then(res => {
      if (!res.ok) throw new Error('Authentication failed');
      return res.json();
    })
    .then(data => {
      if (isRegister) {
        setIsRegister(false);
        alert('Success');
      } else {
        localStorage.setItem('token', data.access_token);
        setToken(data.access_token);
      }
    })
    .catch(err => setError(err.message));
  };

  if (token) return <PortfolioHeatmap token={token} onLogout={() => { localStorage.removeItem('token'); setToken(null); }} />;

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#0a0a0a', color: '#eee', fontFamily: 'sans-serif' }}>
      <form onSubmit={handleAuth} style={{ width: '100%', maxWidth: '350px', padding: '30px', background: '#111', borderRadius: '8px', border: '1px solid #333' }}>
        <h2 style={{ textAlign: 'center', color: '#007bff' }}>{isRegister ? 'Sign Up' : 'Sign In'}</h2>
        {error && <p style={{ color: '#dc3545', textAlign: 'center' }}>{error}</p>}
        <input placeholder="Username" value={username} onChange={e => setUsername(e.target.value)} required style={{ width: '100%', padding: '10px', marginBottom: '10px', background: '#222', color: '#fff', border: '1px solid #333' }} />
        <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required style={{ width: '100%', padding: '10px', marginBottom: '10px', background: '#222', color: '#fff', border: '1px solid #333' }} />
        <button type="submit" style={{ width: '100%', padding: '10px', background: '#007bff', color: '#fff', border: 'none', cursor: 'pointer' }}>{isRegister ? 'REGISTER' : 'LOGIN'}</button>
        <p onClick={() => setIsRegister(!isRegister)} style={{ textAlign: 'center', marginTop: '15px', cursor: 'pointer', color: '#888' }}>{isRegister ? 'Login' : 'Register'}</p>
      </form>
    </div>
  );
};

export default App;