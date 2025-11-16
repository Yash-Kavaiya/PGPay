import React, { useState } from 'react';
import axios from 'axios';
import './ClientForm.css';

const ClientForm = ({ onClientRegistered }) => {
  const [formData, setFormData] = useState({
    businessName: '',
    businessType: '',
    registrationNumber: '',
    taxId: '',
    contactPerson: {
      firstName: '',
      lastName: '',
      position: ''
    },
    email: '',
    phone: '',
    alternatePhone: '',
    address: {
      street: '',
      city: '',
      state: '',
      zipCode: '',
      country: 'USA'
    },
    bankDetails: {
      bankName: '',
      accountNumber: '',
      routingNumber: '',
      accountType: ''
    },
    website: '',
    industryType: '',
    monthlyVolume: '',
    averageTransactionAmount: '',
    notes: ''
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name.includes('.')) {
      const [parent, child] = name.split('.');
      setFormData(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      const response = await axios.post('/api/clients', formData);

      if (response.data.success) {
        setMessage({
          type: 'success',
          text: 'Client registered successfully!'
        });

        // Reset form
        setFormData({
          businessName: '',
          businessType: '',
          registrationNumber: '',
          taxId: '',
          contactPerson: {
            firstName: '',
            lastName: '',
            position: ''
          },
          email: '',
          phone: '',
          alternatePhone: '',
          address: {
            street: '',
            city: '',
            state: '',
            zipCode: '',
            country: 'USA'
          },
          bankDetails: {
            bankName: '',
            accountNumber: '',
            routingNumber: '',
            accountType: ''
          },
          website: '',
          industryType: '',
          monthlyVolume: '',
          averageTransactionAmount: '',
          notes: ''
        });

        if (onClientRegistered) {
          setTimeout(() => onClientRegistered(), 2000);
        }
      }
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Error registering client';
      const errors = error.response?.data?.errors;

      setMessage({
        type: 'error',
        text: errors ? errors.join(', ') : errorMessage
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="client-form-container">
      <h2>Register New Client</h2>

      {message.text && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="client-form">
        {/* Business Information Section */}
        <div className="form-section">
          <h3>Business Information</h3>

          <div className="form-row">
            <div className="form-group">
              <label>Business Name *</label>
              <input
                type="text"
                name="businessName"
                value={formData.businessName}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label>Business Type *</label>
              <select
                name="businessType"
                value={formData.businessType}
                onChange={handleChange}
                required
              >
                <option value="">Select Type</option>
                <option value="sole_proprietor">Sole Proprietor</option>
                <option value="partnership">Partnership</option>
                <option value="llc">LLC</option>
                <option value="corporation">Corporation</option>
                <option value="non_profit">Non-Profit</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Registration Number</label>
              <input
                type="text"
                name="registrationNumber"
                value={formData.registrationNumber}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label>Tax ID</label>
              <input
                type="text"
                name="taxId"
                value={formData.taxId}
                onChange={handleChange}
              />
            </div>
          </div>
        </div>

        {/* Contact Person Section */}
        <div className="form-section">
          <h3>Contact Person</h3>

          <div className="form-row">
            <div className="form-group">
              <label>First Name *</label>
              <input
                type="text"
                name="contactPerson.firstName"
                value={formData.contactPerson.firstName}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label>Last Name *</label>
              <input
                type="text"
                name="contactPerson.lastName"
                value={formData.contactPerson.lastName}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label>Position</label>
              <input
                type="text"
                name="contactPerson.position"
                value={formData.contactPerson.position}
                onChange={handleChange}
              />
            </div>
          </div>
        </div>

        {/* Contact Information Section */}
        <div className="form-section">
          <h3>Contact Information</h3>

          <div className="form-row">
            <div className="form-group">
              <label>Email *</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label>Phone *</label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label>Alternate Phone</label>
              <input
                type="tel"
                name="alternatePhone"
                value={formData.alternatePhone}
                onChange={handleChange}
              />
            </div>
          </div>
        </div>

        {/* Address Section */}
        <div className="form-section">
          <h3>Address</h3>

          <div className="form-group">
            <label>Street Address *</label>
            <input
              type="text"
              name="address.street"
              value={formData.address.street}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>City *</label>
              <input
                type="text"
                name="address.city"
                value={formData.address.city}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label>State *</label>
              <input
                type="text"
                name="address.state"
                value={formData.address.state}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label>ZIP Code *</label>
              <input
                type="text"
                name="address.zipCode"
                value={formData.address.zipCode}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label>Country *</label>
              <input
                type="text"
                name="address.country"
                value={formData.address.country}
                onChange={handleChange}
                required
              />
            </div>
          </div>
        </div>

        {/* Bank Details Section */}
        <div className="form-section">
          <h3>Bank Details (Optional)</h3>

          <div className="form-row">
            <div className="form-group">
              <label>Bank Name</label>
              <input
                type="text"
                name="bankDetails.bankName"
                value={formData.bankDetails.bankName}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label>Account Number</label>
              <input
                type="text"
                name="bankDetails.accountNumber"
                value={formData.bankDetails.accountNumber}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Routing Number</label>
              <input
                type="text"
                name="bankDetails.routingNumber"
                value={formData.bankDetails.routingNumber}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label>Account Type</label>
              <select
                name="bankDetails.accountType"
                value={formData.bankDetails.accountType}
                onChange={handleChange}
              >
                <option value="">Select Type</option>
                <option value="checking">Checking</option>
                <option value="savings">Savings</option>
              </select>
            </div>
          </div>
        </div>

        {/* Business Details Section */}
        <div className="form-section">
          <h3>Business Details</h3>

          <div className="form-row">
            <div className="form-group">
              <label>Website</label>
              <input
                type="url"
                name="website"
                value={formData.website}
                onChange={handleChange}
                placeholder="https://example.com"
              />
            </div>

            <div className="form-group">
              <label>Industry Type</label>
              <select
                name="industryType"
                value={formData.industryType}
                onChange={handleChange}
              >
                <option value="">Select Industry</option>
                <option value="retail">Retail</option>
                <option value="ecommerce">E-commerce</option>
                <option value="services">Services</option>
                <option value="healthcare">Healthcare</option>
                <option value="education">Education</option>
                <option value="hospitality">Hospitality</option>
                <option value="technology">Technology</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Monthly Volume (USD)</label>
              <input
                type="number"
                name="monthlyVolume"
                value={formData.monthlyVolume}
                onChange={handleChange}
                min="0"
              />
            </div>

            <div className="form-group">
              <label>Average Transaction Amount (USD)</label>
              <input
                type="number"
                name="averageTransactionAmount"
                value={formData.averageTransactionAmount}
                onChange={handleChange}
                min="0"
              />
            </div>
          </div>

          <div className="form-group">
            <label>Notes</label>
            <textarea
              name="notes"
              value={formData.notes}
              onChange={handleChange}
              rows="4"
              maxLength="500"
            ></textarea>
          </div>
        </div>

        <button type="submit" className="submit-btn" disabled={loading}>
          {loading ? 'Registering...' : 'Register Client'}
        </button>
      </form>
    </div>
  );
};

export default ClientForm;
