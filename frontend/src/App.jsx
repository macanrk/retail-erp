// src/App.jsx
import React, { useEffect, useState } from 'react';
import io from 'socket.io-client';

// Simple local helpers for auth token management (replace with better storage in production)
const setToken = (t) => localStorage.setItem('erp_token', t);
const getToken = () => localStorage.getItem('erp_token');
const clearToken = () => localStorage.removeItem('erp_token');

function api(path, opts = {}) {
  const headers = opts.headers || {};
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return fetch(path, { credentials: 'include', headers: { 'Content-Type': 'application/json', ...headers }, ...opts })
    .then(async (r) => {
      const text = await r.text();
      try { return JSON.parse(text); } catch { return text; }
    });
}

export default function ERPApp() {
  const [socket, setSocket] = useState(null);
  const [stores, setStores] = useState([]);
  const [selectedStore, setSelectedStore] = useState(null);
  const [devices, setDevices] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [user, setUser] = useState(null);
  const [loginState, setLoginState] = useState({ email: '', password: '' });
  const [showTicketModal, setShowTicketModal] = useState(false);
  const [newTicket, setNewTicket] = useState({ title: '', description: '', priority: 'medium', deviceId: '' });

  // Initialize socket when logged in
  useEffect(() => {
    if (!getToken()) return;
    const s = io(process.env.REACT_APP_API_URL || '', { autoConnect: false });
    s.connect();
    setSocket(s);
    return () => s.disconnect();
  }, [user]);

  useEffect(() => {
    // load stores (public endpoint)
    api('/api/stores')
      .then(setStores)
      .catch(() => setStores([]));
  }, []);

  useEffect(() => {
    if (!selectedStore) return;
    const storeId = selectedStore.id;
    // join socket room
    if (socket) socket.emit('join-store', storeId);

    Promise.all([
      api(`/api/stores/${storeId}`),
      api(`/api/devices/store/${storeId}`),
      api(`/api/tickets/store/${storeId}`),
    ]).then(([storeData, devicesData, ticketsData]) => {
      setSelectedStore((prev) => ({ ...prev, ...storeData }));
      setDevices(devicesData || []);
      setTickets(ticketsData || []);
    }).catch((err) => console.error(err));
  }, [selectedStore?.id, socket]);

  useEffect(() => {
    if (!socket) return;
    // update UI live
    socket.off('ticket-created').on('ticket-created', (ticket) => {
      if (ticket.storeId === selectedStore?.id) setTickets((t) => [ticket, ...t]);
    });
    socket.off('ticket-updated').on('ticket-updated', (ticket) => {
      if (ticket.storeId === selectedStore?.id) setTickets((t) => t.map(x => x.id === ticket.id ? ticket : x));
    });
    socket.off('device-updated').on('device-updated', (device) => {
      if (device.storeId === selectedStore?.id) setDevices((d) => d.map(x => x.id === device.id ? device : x));
    });
  }, [socket, selectedStore]);

  async function handleLogin(e) {
    e.preventDefault();
    try {
      const res = await fetch((process.env.REACT_APP_API_URL || '') + '/api/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginState.email, password: loginState.password })
      });
      const json = await res.json();
      if (json?.accessToken) {
        setToken(json.accessToken);
        setUser(json.user);
        setLoginState({ email: '', password: '' });
      } else {
        alert('Login failed');
      }
    } catch (err) {
      console.error(err);
      alert('Login error');
    }
  }

  function handleLogout() {
    clearToken();
    setUser(null);
    if (socket) socket.disconnect();
    setSocket(null);
  }

  async function createTicket(e) {
    e.preventDefault();
    if (!selectedStore) return;
    try {
      const res = await api(`/api/tickets/store/${selectedStore.id}`, { method: 'POST', body: JSON.stringify(newTicket) });
      setShowTicketModal(false);
      setNewTicket({ title: '', description: '', priority: 'medium', deviceId: '' });
      // socket will push ticket; optimistic update:
      // setTickets(t => [res, ...t]);
    } catch (err) {
      console.error(err);
      alert('Could not create ticket');
    }
  }

  if (!getToken()) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="w-full max-w-md bg-white p-6 rounded shadow">
          <h2 className="text-xl font-bold mb-4">Sign in</h2>
          <form onSubmit={handleLogin}>
            <label className="block mb-2">Email</label>
            <input className="w-full p-2 border rounded mb-3" value={loginState.email} onChange={(e) => setLoginState(s => ({ ...s, email: e.target.value }))} />
            <label className="block mb-2">Password</label>
            <input type="password" className="w-full p-2 border rounded mb-3" value={loginState.password} onChange={(e) => setLoginState(s => ({ ...s, password: e.target.value }))} />
            <button className="w-full p-2 bg-blue-600 text-white rounded">Sign in</button>
          </form>
          <p className="text-sm mt-3 text-gray-600">Use seeded admin: <strong>admin@example.com</strong> / <strong>password123</strong></p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">Retail ERP — Stores</h1>
        <div className="flex items-center gap-4">
          <span className="text-sm">{user?.name} ({user?.role})</span>
          <button className="px-3 py-2 bg-gray-200 rounded" onClick={handleLogout}>Logout</button>
        </div>
      </div>

      {!selectedStore ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {stores.map(s => (
            <div key={s.id} className="p-4 border rounded cursor-pointer hover:shadow" onClick={() => setSelectedStore(s)}>
              <h2 className="text-lg font-semibold">{s.name}</h2>
              <p className="text-sm text-gray-600">{s.location}</p>
              <p className="text-sm">Manager: {s.manager}</p>
            </div>
          ))}
        </div>
      ) : (
        <div>
          <button className="mb-4 px-4 py-2 bg-gray-200 rounded" onClick={() => setSelectedStore(null)}>← Back to stores</button>
          <div className="flex justify-between items-start gap-6">
            <div className="flex-1">
              <h2 className="text-2xl font-bold">{selectedStore.name}</h2>
              <p className="text-sm text-gray-600">{selectedStore.address || selectedStore.location}</p>
              <p className="mt-2">Manager: {selectedStore.manager} — {selectedStore.phone}</p>

              <div className="mt-6">
                <h3 className="font-semibold">Devices</h3>
                <div className="mt-2 border rounded p-2">
                  {devices.length ? (
                    <ul>
                      {devices.map(d => <li key={d.id} className="py-2 border-b">{d.name} — {d.type} — {d.status}</li>)}
                    </ul>
                  ) : <p className="text-gray-600">No devices</p>}
                </div>
              </div>

              <div className="mt-6">
                <h3 className="font-semibold">Tickets</h3>
                <div className="mt-2 border rounded p-2">
                  <div className="mb-3 flex gap-2">
                    <button className="px-3 py-1 bg-green-600 text-white rounded" onClick={() => setShowTicketModal(true)}>New Ticket</button>
                  </div>
                  {tickets.length ? (
                    <ul>
                      {tickets.map(t => (
                        <li key={t.id} className="py-2 border-b flex justify-between items-center">
                          <div>
                            <div className="font-medium">{t.title}</div>
                            <div className="text-sm text-gray-600">{t.description}</div>
                          </div>
                          <div className="text-sm">{t.status} / {t.priority}</div>
                        </li>
                      ))}
                    </ul>
                  ) : <p className="text-gray-600">No tickets</p>}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {showTicketModal && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center">
          <div className="bg-white p-6 rounded w-full max-w-lg">
            <h3 className="text-lg font-semibold mb-3">New Ticket</h3>
            <form onSubmit={createTicket}>
              <label className="block">Title</label>
              <input required value={newTicket.title} onChange={(e) => setNewTicket(s => ({ ...s, title: e.target.value }))} className="w-full p-2 border rounded mb-2" />
              <label className="block">Description</label>
              <textarea value={newTicket.description} onChange={(e) => setNewTicket(s => ({ ...s, description: e.target.value }))} className="w-full p-2 border rounded mb-2" />
              <label className="block">Priority</label>
              <select value={newTicket.priority} onChange={(e) => setNewTicket(s => ({ ...s, priority: e.target.value }))} className="w-full p-2 border rounded mb-4">
                <option value="low">low</option>
                <option value="medium">medium</option>
                <option value="high">high</option>
                <option value="urgent">urgent</option>
              </select>

              <div className="flex gap-2 justify-end">
                <button type="button" className="px-3 py-2" onClick={() => setShowTicketModal(false)}>Cancel</button>
                <button className="px-4 py-2 bg-blue-600 text-white rounded">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
