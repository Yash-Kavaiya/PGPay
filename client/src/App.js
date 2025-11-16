import React, { useState } from 'react';
import ClientForm from './components/ClientForm';
import ClientList from './components/ClientList';
import './App.css';

function App() {
  const [activeTab, setActiveTab] = useState('register');
  const [refreshList, setRefreshList] = useState(false);

  const handleClientRegistered = () => {
    setRefreshList(!refreshList);
    setActiveTab('list');
  };

  return (
    <div className="App">
      <header className="app-header">
        <h1>PGPay</h1>
        <p>Payment Gateway Client Management</p>
      </header>

      <div className="tab-navigation">
        <button
          className={activeTab === 'register' ? 'active' : ''}
          onClick={() => setActiveTab('register')}
        >
          Register New Client
        </button>
        <button
          className={activeTab === 'list' ? 'active' : ''}
          onClick={() => setActiveTab('list')}
        >
          View Clients
        </button>
      </div>

      <div className="content">
        {activeTab === 'register' ? (
          <ClientForm onClientRegistered={handleClientRegistered} />
        ) : (
          <ClientList key={refreshList} />
        )}
      </div>
    </div>
  );
}

export default App;
