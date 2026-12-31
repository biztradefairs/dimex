'use client'

import React from "react"
import { useState, useEffect } from 'react'
import { X, Loader2, CheckCircle, AlertCircle } from 'lucide-react'

interface VisitorRegistrationFormProps {
  isOpen: boolean
  onClose: () => void
  companyName?: string // This will come from the exhibitor
}

const COUNTRIES_API = 'https://countriesnow.space/api/v0.1/countries/positions';
const STATES_API = 'https://countriesnow.space/api/v0.1/countries/states';
const CITIES_API = 'https://countriesnow.space/api/v0.1/countries/state/cities';

// API Base URL
function getApiBaseUrl() {
  const raw = (
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    'https://diemex-backend.onrender.com/api'
  ).replace(/\/$/, '');
  return raw.endsWith('/api') ? raw : `${raw}/api`;
}
const API_BASE_URL = getApiBaseUrl();

export default function VisitorRegistrationForm({
  isOpen,
  onClose,
  companyName, // This comes from the exhibitor
}: VisitorRegistrationFormProps) {
  const [step, setStep] = useState<'form' | 'otp' | 'success'>('form')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [resendTimer, setResendTimer] = useState(0)
  const [formData, setFormData] = useState({
    name: '',
    designation: '',
    address: '',
    country: '',
    state: '',
    city: '',
    email: '',
    mobile: '',
  })
  const [otp, setOtp] = useState('')
  const [countries, setCountries] = useState<string[]>([])
  const [states, setStates] = useState<string[]>([])
  const [cities, setCities] = useState<string[]>([])
  const [loadingCountries, setLoadingCountries] = useState(false)
  const [loadingStates, setLoadingStates] = useState(false)
  const [loadingCities, setLoadingCities] = useState(false)
  const [countriesFailed, setCountriesFailed] = useState(false)
  const [statesFailed, setStatesFailed] = useState(false)
  const [citiesFailed, setCitiesFailed] = useState(false)

  useEffect(() => {
    if (!isOpen || countries.length > 0) return
    let active = true
    setLoadingCountries(true)
    setCountriesFailed(false)
    fetch(COUNTRIES_API)
      .then((res) => res.json())
      .then((json) => {
        if (!active) return
        if (!json?.error && Array.isArray(json?.data)) {
          const names = json.data
            .map((item: { name?: string }) => item.name)
            .filter((n: unknown): n is string => typeof n === 'string' && n.trim().length > 0)
            .sort((a: string, b: string) => a.localeCompare(b))
          setCountries(names)
        } else {
          setCountriesFailed(true)
        }
      })
      .catch(() => {
        if (active) setCountriesFailed(true)
      })
      .finally(() => {
        if (active) setLoadingCountries(false)
      })
    return () => { active = false }
  }, [isOpen, countries.length])

  useEffect(() => {
    if (!formData.country) {
      setStates([])
      setCities([])
      return
    }
    let active = true
    setLoadingStates(true)
    setStatesFailed(false)
    fetch(STATES_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ country: formData.country }),
    })
      .then((res) => res.json())
      .then((json) => {
        if (!active) return
        if (!json?.error && Array.isArray(json?.data?.states)) {
          const names = json.data.states
            .map((s: { name?: string }) => s.name)
            .filter((n: unknown): n is string => typeof n === 'string' && n.trim().length > 0)
            .sort((a: string, b: string) => a.localeCompare(b))
          setStates(names)
        } else {
          setStates([])
          setStatesFailed(true)
        }
      })
      .catch(() => {
        if (active) {
          setStates([])
          setStatesFailed(true)
        }
      })
      .finally(() => {
        if (active) setLoadingStates(false)
      })
    return () => { active = false }
  }, [formData.country])

  useEffect(() => {
    if (!formData.country || !formData.state) {
      setCities([])
      return
    }
    let active = true
    setLoadingCities(true)
    setCitiesFailed(false)
    fetch(CITIES_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ country: formData.country, state: formData.state }),
    })
      .then((res) => res.json())
      .then((json) => {
        if (!active) return
        if (!json?.error && Array.isArray(json?.data)) {
          const names = json.data
            .filter((n: unknown): n is string => typeof n === 'string' && n.trim().length > 0)
            .sort((a: string, b: string) => a.localeCompare(b))
          setCities(names)
        } else {
          setCities([])
          setCitiesFailed(true)
        }
      })
      .catch(() => {
        if (active) {
          setCities([])
          setCitiesFailed(true)
        }
      })
      .finally(() => {
        if (active) setLoadingCities(false)
      })
    return () => { active = false }
  }, [formData.country, formData.state])

  // Reset form when modal closes
  useEffect(() => {
    if (!isOpen) {
      setTimeout(() => {
        setStep('form')
        setFormData({
          name: '',
          designation: '',
          address: '',
          country: '',
          state: '',
          city: '',
          email: '',
          mobile: '',
        })
        setOtp('')
        setError('')
        setSuccessMessage('')
        setResendTimer(0)
      }, 300)
    }
  }, [isOpen])

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    setError('') // Clear error on input change
  }

  const validateForm = () => {
    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(formData.email)) {
      setError('Please enter a valid email address')
      return false
    }

    // Mobile validation (10 digits)
    const mobileRegex = /^\d{10}$/
    if (!mobileRegex.test(formData.mobile)) {
      setError('Please enter a valid 10-digit mobile number')
      return false
    }

    return true
  }

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) {
      return
    }

    // Make sure we have a company name


    setLoading(true)
    setError('')

    try {
      const response = await fetch(`${API_BASE_URL}/visitors/send-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email,
          name: formData.name,
          mobile: formData.mobile,
          company: companyName || 'Visitor'
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || data.message || 'Failed to send OTP')
      }

      setStep('otp')
      setSuccessMessage(`Verification code sent to ${formData.email}`)
      
      // Start resend timer
      setResendTimer(60)
      const timer = setInterval(() => {
        setResendTimer((prev) => {
          if (prev <= 1) {
            clearInterval(timer)
            return 0
          }
          return prev - 1
        })
      }, 1000)

    } catch (error: any) {
      setError(error.message || 'Error sending OTP. Please try again.')
      console.error('Error sending OTP:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleResendOtp = async () => {
    if (resendTimer > 0) return

    setLoading(true)
    setError('')
    setSuccessMessage('')

    try {
      const response = await fetch(`${API_BASE_URL}/visitors/resend-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || data.message || 'Failed to resend OTP')
      }

      setSuccessMessage(`New verification code sent to ${formData.email}`)
      setResendTimer(60)
      const timer = setInterval(() => {
        setResendTimer((prev) => {
          if (prev <= 1) {
            clearInterval(timer)
            return 0
          }
          return prev - 1
        })
      }, 1000)

    } catch (error: any) {
      setError(error.message || 'Error resending OTP. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (otp.length !== 6) {
      setError('Please enter a valid 6-digit OTP')
      return
    }

    setLoading(true)
    setError('')

    try {
      const response = await fetch(`${API_BASE_URL}/visitors/verify-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          company: companyName || 'Visitor',
          otp: otp
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || data.message || 'Failed to verify OTP')
      }

      // Registration successful
      setStep('success')
      setSuccessMessage('Registration completed successfully! Check your email for confirmation.')
      
      // Auto close after 3 seconds
      setTimeout(() => {
        onClose()
      }, 3000)

    } catch (error: any) {
      setError(error.message || 'Error verifying OTP. Please try again.')
      console.error('Error verifying OTP:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    if (!loading) {
      onClose()
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/40 px-4 py-6 md:py-0">
      <div className="bg-white rounded-lg w-full max-w-lg md:max-w-2xl max-h-[90vh] md:max-h-[85vh] overflow-hidden flex flex-col">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 md:p-6 border-b border-slate-200 bg-white gap-2 sticky top-0 z-10">
          <h2 className="text-lg md:text-xl font-bold text-slate-900 truncate">
            {step === 'form' && 'Visitor Registration Form'}
            {step === 'otp' && 'Email Verification'}
            {step === 'success' && 'Registration Successful!'}
          </h2>
          <button
            onClick={handleClose}
            disabled={loading}
            className="text-slate-400 hover:text-slate-600 transition-colors flex-shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Company Info Banner - Shows which company they're registering for */}
        {companyName && step === 'form' && (
          <div className="mx-4 md:mx-6 mt-4 p-3 bg-[#E8F1F8] border border-[#004A96]/30 rounded">
            <p className="text-sm text-[#004A96]">
              <span className="font-medium">Registering for:</span> {companyName}
            </p>
          </div>
        )}

        {/* Messages */}
        {error && (
          <div className="mx-4 md:mx-6 mt-4 p-3 bg-red-50 border border-red-200 rounded flex items-start gap-2">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        {successMessage && step !== 'success' && (
          <div className="mx-4 md:mx-6 mt-4 p-3 bg-green-50 border border-green-200 rounded flex items-start gap-2">
            <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-green-600">{successMessage}</p>
          </div>
        )}

        {/* Form Content */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6">
          {step === 'form' && (
            <form onSubmit={handleSendOtp} className="space-y-4 md:space-y-5">
              
              {/* Name */}
              <div>
                <label className="block text-sm font-medium text-slate-900 mb-1 md:mb-2">
                  Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  required
                  disabled={loading}
                  className="w-full px-3 py-2 md:px-4 md:py-2.5 bg-white border border-slate-300 rounded text-slate-900 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent disabled:bg-slate-100 disabled:cursor-not-allowed"
                  placeholder="Enter your full name"
                />
              </div>

              {/* Designation */}
              <div>
                <label className="block text-sm font-medium text-slate-900 mb-1 md:mb-2">
                  Designation <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="designation"
                  value={formData.designation}
                  onChange={handleInputChange}
                  required
                  disabled={loading}
                  className="w-full px-3 py-2 md:px-4 md:py-2.5 bg-white border border-slate-300 rounded text-slate-900 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent disabled:bg-slate-100 disabled:cursor-not-allowed"
                  placeholder="Enter your designation"
                />
              </div>

              {/* Address */}
              <div>
                <label className="block text-sm font-medium text-slate-900 mb-1 md:mb-2">
                  Address <span className="text-red-500">*</span>
                </label>
                <textarea
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  required
                  disabled={loading}
                  rows={2}
                  className="w-full px-3 py-2 md:px-4 md:py-2.5 bg-white border border-slate-300 rounded text-slate-900 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent disabled:bg-slate-100 disabled:cursor-not-allowed resize-none"
                  placeholder="Enter your address"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5">
                {/* Country */}
                <div>
                  <label className="block text-sm font-medium text-slate-900 mb-1 md:mb-2">
                    Country <span className="text-red-500">*</span>
                  </label>
                  {countriesFailed ? (
                    <input
                      type="text"
                      name="country"
                      value={formData.country}
                      onChange={(e) => {
                        setFormData((prev) => ({ ...prev, country: e.target.value, state: '', city: '' }))
                        setError('')
                      }}
                      required
                      disabled={loading}
                      className="w-full px-3 py-2 md:px-4 md:py-2.5 bg-white border border-slate-300 rounded text-slate-900 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent disabled:bg-slate-100 disabled:cursor-not-allowed"
                      placeholder="Enter country"
                    />
                  ) : (
                    <select
                      name="country"
                      value={formData.country}
                      onChange={(e) => {
                        setFormData((prev) => ({ ...prev, country: e.target.value, state: '', city: '' }))
                        setError('')
                      }}
                      required
                      disabled={loading || loadingCountries}
                      className="w-full px-3 py-2 md:px-4 md:py-2.5 bg-white border border-slate-300 rounded text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent cursor-pointer disabled:bg-slate-100 disabled:cursor-not-allowed"
                    >
                      <option value="">{loadingCountries ? 'Loading countries...' : 'Select Country'}</option>
                      {countries.map((country) => (
                        <option key={country} value={country}>
                          {country}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {/* State */}
                <div>
                  <label className="block text-sm font-medium text-slate-900 mb-1 md:mb-2">
                    State <span className="text-red-500">*</span>
                  </label>
                  {statesFailed || (formData.country && !loadingStates && states.length === 0) ? (
                    <input
                      type="text"
                      name="state"
                      value={formData.state}
                      onChange={(e) => {
                        setFormData((prev) => ({ ...prev, state: e.target.value, city: '' }))
                        setError('')
                      }}
                      required
                      disabled={loading || !formData.country}
                      className="w-full px-3 py-2 md:px-4 md:py-2.5 bg-white border border-slate-300 rounded text-slate-900 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent disabled:bg-slate-100 disabled:cursor-not-allowed"
                      placeholder={formData.country ? 'Enter state' : 'Select country first'}
                    />
                  ) : (
                    <select
                      name="state"
                      value={formData.state}
                      onChange={(e) => {
                        setFormData((prev) => ({ ...prev, state: e.target.value, city: '' }))
                        setError('')
                      }}
                      required
                      disabled={loading || !formData.country || loadingStates}
                      className="w-full px-3 py-2 md:px-4 md:py-2.5 bg-white border border-slate-300 rounded text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent cursor-pointer disabled:bg-slate-100 disabled:cursor-not-allowed"
                    >
                      <option value="">
                        {!formData.country
                          ? 'Select country first'
                          : loadingStates
                            ? 'Loading states...'
                            : 'Select State'}
                      </option>
                      {states.map((state) => (
                        <option key={state} value={state}>
                          {state}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {/* City */}
                <div>
                  <label className="block text-sm font-medium text-slate-900 mb-1 md:mb-2">
                    City <span className="text-red-500">*</span>
                  </label>
                  {citiesFailed || (formData.state && !loadingCities && cities.length === 0) ? (
                    <input
                      type="text"
                      name="city"
                      value={formData.city}
                      onChange={handleInputChange}
                      required
                      disabled={loading || !formData.state}
                      className="w-full px-3 py-2 md:px-4 md:py-2.5 bg-white border border-slate-300 rounded text-slate-900 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent disabled:bg-slate-100 disabled:cursor-not-allowed"
                      placeholder={formData.state ? 'Enter city' : 'Select state first'}
                    />
                  ) : (
                    <select
                      name="city"
                      value={formData.city}
                      onChange={handleInputChange}
                      required
                      disabled={loading || !formData.state || loadingCities}
                      className="w-full px-3 py-2 md:px-4 md:py-2.5 bg-white border border-slate-300 rounded text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent cursor-pointer disabled:bg-slate-100 disabled:cursor-not-allowed"
                    >
                      <option value="">
                        {!formData.state
                          ? 'Select state first'
                          : loadingCities
                            ? 'Loading cities...'
                            : 'Select City'}
                      </option>
                      {cities.map((city) => (
                        <option key={city} value={city}>
                          {city}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="block text-sm font-medium text-slate-900 mb-1 md:mb-2">
                  Email <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  required
                  disabled={loading}
                  className="w-full px-3 py-2 md:px-4 md:py-2.5 bg-white border border-slate-300 rounded text-slate-900 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent disabled:bg-slate-100 disabled:cursor-not-allowed"
                  placeholder="Enter email address"
                />
                <p className="text-xs text-slate-500 mt-1">
                  We'll send a verification code to this email.
                </p>
              </div>

              {/* Mobile Number */}
              <div>
                <label className="block text-sm font-medium text-slate-900 mb-1 md:mb-2">
                  Mobile Number <span className="text-red-500">*</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value="+91"
                    disabled
                    className="w-14 md:w-16 px-2 md:px-4 py-2 md:py-2.5 bg-slate-100 border border-slate-300 rounded text-slate-900 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                  <input
                    type="tel"
                    name="mobile"
                    value={formData.mobile}
                    onChange={handleInputChange}
                    required
                    disabled={loading}
                    maxLength={10}
                    pattern="[0-9]{10}"
                    className="flex-1 px-3 py-2 md:px-4 md:py-2.5 bg-white border border-slate-300 rounded text-slate-900 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent disabled:bg-slate-100 disabled:cursor-not-allowed"
                    placeholder="Enter 10-digit mobile number"
                  />
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full px-4 py-3 bg-[#004A96] text-white font-medium rounded hover:bg-[#003875] disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm md:text-base flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Sending OTP...
                  </>
                ) : (
                  'Send Verification Code'
                )}
              </button>

              <p className="text-xs text-center text-slate-500 mt-4">
                By registering, you agree to our Terms & Conditions and Privacy Policy.
              </p>
            </form>
          )}

          {step === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-5">
              <div className="text-center">
                <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
                <p className="text-sm text-slate-600 mb-2">
                  We've sent a verification code to
                </p>
                <p className="text-sm font-medium text-slate-900 mb-4">
                  {formData.email}
                </p>
                {companyName && (
                  <p className="text-xs text-slate-500 mb-4">
                    Registering for: <span className="font-medium">{companyName}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-900 mb-2">
                  Verification Code <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  required
                  disabled={loading}
                  maxLength={6}
                  pattern="[0-9]{6}"
                  placeholder="Enter 6-digit code"
                  className="w-full px-4 py-3 bg-white border border-slate-300 rounded text-slate-900 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent text-center tracking-widest text-lg disabled:bg-slate-100 disabled:cursor-not-allowed"
                />
              </div>

              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="w-full px-4 py-3 bg-[#004A96] text-white font-medium rounded hover:bg-[#003875] disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm md:text-base flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  'Verify & Complete Registration'
                )}
              </button>

              <div className="flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => setStep('form')}
                  disabled={loading}
                  className="px-4 py-2.5 text-slate-900 font-medium rounded border border-slate-300 hover:bg-slate-50 transition-colors text-sm md:text-base flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Back to Form
                </button>

                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={loading || resendTimer > 0}
                  className="px-4 py-2.5 text-slate-900 font-medium rounded border border-slate-300 hover:bg-slate-50 transition-colors text-sm md:text-base flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend Code'}
                </button>
              </div>

              <p className="text-xs text-center text-slate-500 mt-4">
                Didn't receive the code? Check your spam folder or try resending.
              </p>
            </form>
          )}

          {step === 'success' && (
            <div className="text-center py-8">
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle className="w-10 h-10 text-green-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">
                Registration Successful!
              </h3>
              <p className="text-slate-600 mb-6">
                Thank you for registering for {companyName}. A confirmation email has been sent to {formData.email}
              </p>
              <div className="bg-slate-50 rounded-lg p-4 mb-6 text-left">
                <h4 className="font-medium text-slate-900 mb-2">Registration Details:</h4>
                <p className="text-sm text-slate-600"><span className="font-medium">Name:</span> {formData.name}</p>
                <p className="text-sm text-slate-600"><span className="font-medium">Company:</span> {companyName}</p>
                <p className="text-sm text-slate-600"><span className="font-medium">Email:</span> {formData.email}</p>
                <p className="text-sm text-slate-600"><span className="font-medium">Mobile:</span> {formData.mobile}</p>
              </div>
              <p className="text-sm text-slate-500">
                This window will close automatically in 3 seconds...
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
