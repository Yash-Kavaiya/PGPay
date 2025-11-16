import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './ClientList.css';

const ClientList = () => {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedClient, setSelectedClient] = useState(null);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchClients();
  }, [filter]);

  const fetchClients = async () => {
    try {
      setLoading(true);
      const url = filter === 'all' ? '/api/clients' : `/api/clients?status=${filter}`;
      const response = await axios.get(url);

      if (response.data.success) {
        setClients(response.data.data);
      }
    } catch (err) {
      setError('Error fetching clients');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadgeClass = (status) => {
    const statusClasses = {
      pending: 'status-pending',
      active: 'status-active',
      suspended: 'status-suspended',
      inactive: 'status-inactive'
    };
    return statusClasses[status] || '';
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="client-list-container">
        <div className="loading">Loading clients...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="client-list-container">
        <div className="error">{error}</div>
      </div>
    );
  }

  return (
    <div className="client-list-container">
      <div className="list-header">
        <h2>Registered Clients</h2>
        <div className="filter-controls">
          <label>Filter by Status:</label>
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">All</option>
            <option value="pending">Pending</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      {clients.length === 0 ? (
        <div className="no-clients">
          <p>No clients found</p>
        </div>
      ) : (
        <div className="clients-grid">
          {clients.map((client) => (
            <div key={client._id} className="client-card">
              <div className="card-header">
                <h3>{client.businessName}</h3>
                <span className={`status-badge ${getStatusBadgeClass(client.status)}`}>
                  {client.status}
                </span>
              </div>

              <div className="card-body">
                <div className="client-info">
                  <div className="info-item">
                    <span className="label">Contact:</span>
                    <span className="value">
                      {client.contactPerson.firstName} {client.contactPerson.lastName}
                    </span>
                  </div>

                  <div className="info-item">
                    <span className="label">Email:</span>
                    <span className="value">{client.email}</span>
                  </div>

                  <div className="info-item">
                    <span className="label">Phone:</span>
                    <span className="value">{client.phone}</span>
                  </div>

                  <div className="info-item">
                    <span className="label">Business Type:</span>
                    <span className="value">{client.businessType}</span>
                  </div>

                  {client.industryType && (
                    <div className="info-item">
                      <span className="label">Industry:</span>
                      <span className="value">{client.industryType}</span>
                    </div>
                  )}

                  <div className="info-item">
                    <span className="label">Location:</span>
                    <span className="value">
                      {client.address.city}, {client.address.state}
                    </span>
                  </div>

                  <div className="info-item">
                    <span className="label">Registered:</span>
                    <span className="value">{formatDate(client.createdAt)}</span>
                  </div>
                </div>

                <button
                  className="view-details-btn"
                  onClick={() => setSelectedClient(client)}
                >
                  View Details
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedClient && (
        <div className="modal-overlay" onClick={() => setSelectedClient(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="close-btn" onClick={() => setSelectedClient(null)}>
              &times;
            </button>

            <h2>{selectedClient.businessName}</h2>

            <div className="detail-section">
              <h3>Business Information</h3>
              <p><strong>Business Type:</strong> {selectedClient.businessType}</p>
              {selectedClient.registrationNumber && (
                <p><strong>Registration Number:</strong> {selectedClient.registrationNumber}</p>
              )}
              {selectedClient.taxId && (
                <p><strong>Tax ID:</strong> {selectedClient.taxId}</p>
              )}
              {selectedClient.website && (
                <p><strong>Website:</strong> <a href={selectedClient.website} target="_blank" rel="noopener noreferrer">{selectedClient.website}</a></p>
              )}
            </div>

            <div className="detail-section">
              <h3>Contact Person</h3>
              <p><strong>Name:</strong> {selectedClient.contactPerson.firstName} {selectedClient.contactPerson.lastName}</p>
              {selectedClient.contactPerson.position && (
                <p><strong>Position:</strong> {selectedClient.contactPerson.position}</p>
              )}
              <p><strong>Email:</strong> {selectedClient.email}</p>
              <p><strong>Phone:</strong> {selectedClient.phone}</p>
              {selectedClient.alternatePhone && (
                <p><strong>Alternate Phone:</strong> {selectedClient.alternatePhone}</p>
              )}
            </div>

            <div className="detail-section">
              <h3>Address</h3>
              <p>{selectedClient.address.street}</p>
              <p>{selectedClient.address.city}, {selectedClient.address.state} {selectedClient.address.zipCode}</p>
              <p>{selectedClient.address.country}</p>
            </div>

            {selectedClient.bankDetails?.bankName && (
              <div className="detail-section">
                <h3>Bank Details</h3>
                <p><strong>Bank Name:</strong> {selectedClient.bankDetails.bankName}</p>
                <p><strong>Account Type:</strong> {selectedClient.bankDetails.accountType}</p>
              </div>
            )}

            {selectedClient.notes && (
              <div className="detail-section">
                <h3>Notes</h3>
                <p>{selectedClient.notes}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ClientList;
