import { useState } from 'react'
import './App.css'
import { api } from './services/api'

const initialServices = [
  { id: 1, name: 'General Consultation', duration: '30 min', price: 25, active: true },
  { id: 2, name: 'Business Meeting', duration: '60 min', price: 50, active: true },
  { id: 3, name: 'Technical Support', duration: '45 min', price: 35, active: true },
]

const months = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

const availableTimes = [
  '09:00', '09:30', '10:00', '10:30',
  '11:00', '11:30', '12:00', '12:30',
  '13:00', '13:30', '14:00', '14:30',
  '15:00', '15:30', '16:00', '16:30',
]

const pickerStyles = {
  container: { position: 'relative', width: '100%' },
  trigger: {
    width: '100%', minHeight: '52px', padding: '14px 16px',
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    border: '1px solid #dce2eb', borderRadius: '12px',
    background: '#ffffff', color: '#344054', fontSize: '14px',
    cursor: 'pointer', textAlign: 'left',
  },
  popup: {
    position: 'absolute', top: 'calc(100% + 10px)', left: 0,
    zIndex: 1000, width: '100%', maxWidth: '370px', padding: '20px',
    background: '#ffffff', border: '1px solid #e4e7ec',
    borderRadius: '16px', boxShadow: '0 15px 40px rgba(16, 24, 40, 0.14)',
  },
  header: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    gap: '8px', marginBottom: '20px',
  },
  navigationButton: {
    width: '34px', height: '34px', border: 'none',
    borderRadius: '9px', background: '#f2f4f7',
    color: '#344054', fontSize: '22px', cursor: 'pointer',
  },
  selectors: { display: 'flex', gap: '7px', alignItems: 'center' },
  select: {
    padding: '8px 7px', border: '1px solid #e4e7ec',
    borderRadius: '8px', background: '#ffffff',
    color: '#263247', fontSize: '13px', fontWeight: '600',
    cursor: 'pointer',
  },
  grid: {
    display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
    gap: '5px', textAlign: 'center',
  },
  weekday: { padding: '9px 0', color: '#98a2b3', fontSize: '12px', fontWeight: '600' },
  day: {
    height: '39px', width: '100%', border: 'none',
    borderRadius: '10px', background: '#ffffff',
    color: '#344054', fontSize: '13px', cursor: 'pointer',
  },
  selectedDay: {
    height: '39px', width: '100%', border: 'none',
    borderRadius: '10px', background: '#4f46e5',
    color: '#ffffff', fontSize: '13px', fontWeight: '600',
    cursor: 'pointer',
  },
  close: {
    width: '100%', marginTop: '18px', padding: '11px',
    border: 'none', borderRadius: '9px', background: '#f2f4f7',
    color: '#475467', fontWeight: '600', cursor: 'pointer',
  },
}

function formatDate(date) {
  if (!date) return ''
  const [year, month, day] = date.split('-')
  return `${months[Number(month) - 1]} ${Number(day)}, ${year}`
}

function getLocalDateString() {
  const today = new Date()
  return [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-')
}

function DatePicker({ value, onChange }) {
  const today = new Date()
  const [open, setOpen] = useState(false)
  const [month, setMonth] = useState(
    value ? Number(value.split('-')[1]) - 1 : today.getMonth()
  )
  const [year, setYear] = useState(
    value ? Number(value.split('-')[0]) : today.getFullYear()
  )

  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const offset = (firstDay + 6) % 7
  const todayString = getLocalDateString()

  const changeMonth = (amount) => {
    const next = new Date(year, month + amount, 1)
    if (
      next.getFullYear() < today.getFullYear() ||
      (next.getFullYear() === today.getFullYear() &&
        next.getMonth() < today.getMonth())
    ) return

    setMonth(next.getMonth())
    setYear(next.getFullYear())
  }

  const chooseDay = (day) => {
    const date = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    if (date < todayString) return
    onChange(date)
    setOpen(false)
  }

  return (
    <div style={pickerStyles.container}>
      <button type="button" style={pickerStyles.trigger} onClick={() => setOpen(!open)}>
        <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '19px', color: '#4f46e5' }}>▦</span>
          {value ? formatDate(value) : 'Choose appointment date'}
        </span>
        <span style={{ color: '#667085' }}>⌄</span>
      </button>

      {open && (
        <div style={pickerStyles.popup}>
          <div style={pickerStyles.header}>
            <button
              type="button"
              style={{
                ...pickerStyles.navigationButton,
                opacity: year === today.getFullYear() && month === today.getMonth() ? 0.3 : 1,
              }}
              disabled={year === today.getFullYear() && month === today.getMonth()}
              onClick={() => changeMonth(-1)}
            >
              ‹
            </button>

            <div style={pickerStyles.selectors}>
              <select
                style={pickerStyles.select}
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
              >
                {months.map((name, index) => (
                  <option
                    key={name}
                    value={index}
                    disabled={year === today.getFullYear() && index < today.getMonth()}
                  >
                    {name}
                  </option>
                ))}
              </select>

              <select
                style={pickerStyles.select}
                value={year}
                onChange={(e) => {
                  const newYear = Number(e.target.value)
                  setYear(newYear)
                  if (newYear === today.getFullYear() && month < today.getMonth()) {
                    setMonth(today.getMonth())
                  }
                }}
              >
                {Array.from({ length: 11 }, (_, index) => today.getFullYear() + index).map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </div>

            <button type="button" style={pickerStyles.navigationButton} onClick={() => changeMonth(1)}>
              ›
            </button>
          </div>

          <div style={pickerStyles.grid}>
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
              <div key={day} style={pickerStyles.weekday}>{day}</div>
            ))}

            {Array.from({ length: offset }, (_, index) => (
              <div key={`empty-${index}`} />
            ))}

            {Array.from({ length: daysInMonth }, (_, index) => {
              const day = index + 1
              const date = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
              const disabled = date < todayString
              const selected = value === date

              return (
                <button
                  type="button"
                  key={day}
                  disabled={disabled}
                  style={{
                    ...(selected ? pickerStyles.selectedDay : pickerStyles.day),
                    ...(disabled ? {
                      color: '#d0d5dd',
                      background: '#ffffff',
                      cursor: 'not-allowed',
                    } : {}),
                  }}
                  onClick={() => chooseDay(day)}
                  onMouseEnter={(e) => {
                    if (!disabled && !selected) {
                      e.currentTarget.style.background = '#eef2ff'
                      e.currentTarget.style.color = '#4f46e5'
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!disabled && !selected) {
                      e.currentTarget.style.background = '#ffffff'
                      e.currentTarget.style.color = '#344054'
                    }
                  }}
                >
                  {day}
                </button>
              )
            })}
          </div>

          <button type="button" style={pickerStyles.close} onClick={() => setOpen(false)}>
            Close
          </button>
        </div>
      )}
    </div>
  )
}

function TimeSlots({ value, onChange, date, appointments }) {
  const todayString = getLocalDateString()
  const isToday = date === todayString
  const currentTime = new Date().getHours() * 60 + new Date().getMinutes()

  const isPastTime = (time) => {
    if (!isToday) return false
    const [hour, minute] = time.split(':').map(Number)
    return hour * 60 + minute <= currentTime
  }

  const isBooked = (time) => appointments.some(
    (appointment) =>
      appointment.date === date &&
      appointment.time === time &&
      appointment.status !== 'CANCELLED'
  )

  if (!date) {
    return (
      <div style={{
        padding: '22px 16px', background: '#f8f9fc',
        border: '1px dashed #d0d5dd', borderRadius: '12px',
        textAlign: 'center', color: '#98a2b3', fontSize: '14px',
      }}>
        <div style={{ fontSize: '24px', marginBottom: '8px' }}>◷</div>
        Please select a date first to see available times.
      </div>
    )
  }

  const availableCount = availableTimes.filter(
    (time) => !isBooked(time) && !isPastTime(time)
  ).length

  return (
    <div>
      <div style={{
        display: 'flex', justifyContent: 'space-between',
        alignItems: 'center', marginBottom: '12px',
        flexWrap: 'wrap', gap: '8px',
      }}>
        <span style={{ fontSize: '13px', color: '#667085' }}>
          Choose your preferred time
        </span>
        <span style={{
          fontSize: '12px', fontWeight: '600', color: '#16a36a',
          background: '#ecfdf3', padding: '5px 9px', borderRadius: '20px',
        }}>
          {availableCount} slots available
        </span>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(85px, 1fr))',
        gap: '10px',
      }}>
        {availableTimes.map((time) => {
          const booked = isBooked(time)
          const past = isPastTime(time)
          const disabled = booked || past
          const selected = value === time

          return (
            <button
              type="button"
              key={time}
              disabled={disabled}
              onClick={() => onChange(time)}
              style={{
                minHeight: '48px', padding: '9px 5px',
                display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'center',
                gap: '3px',
                border: selected ? '1px solid #4f46e5' : '1px solid #dce2eb',
                borderRadius: '10px',
                background: selected ? '#4f46e5' : disabled ? '#f2f4f7' : '#ffffff',
                color: selected ? '#ffffff' : disabled ? '#b5bdca' : '#344054',
                fontSize: '14px', fontWeight: '600',
                cursor: disabled ? 'not-allowed' : 'pointer',
                boxShadow: selected ? '0 4px 12px rgba(79,70,229,0.20)' : 'none',
                transition: 'all 0.2s ease',
                textDecoration: booked ? 'line-through' : 'none',
              }}
              onMouseEnter={(e) => {
                if (!disabled && !selected) {
                  e.currentTarget.style.borderColor = '#4f46e5'
                  e.currentTarget.style.background = '#f5f5ff'
                  e.currentTarget.style.color = '#4f46e5'
                }
              }}
              onMouseLeave={(e) => {
                if (!disabled && !selected) {
                  e.currentTarget.style.borderColor = '#dce2eb'
                  e.currentTarget.style.background = '#ffffff'
                  e.currentTarget.style.color = '#344054'
                }
              }}
            >
              {time}
              {booked && <span style={{ fontSize: '9px', textDecoration: 'none' }}>Booked</span>}
              {!booked && past && <span style={{ fontSize: '9px' }}>Passed</span>}
            </button>
          )
        })}
      </div>

      {value && (
        <div style={{
          marginTop: '15px', padding: '12px 14px',
          background: '#eef2ff', borderRadius: '10px',
          color: '#344054', fontSize: '13px',
        }}>
          <span style={{ color: '#667085' }}>Selected appointment time: </span>
          <strong style={{ color: '#4f46e5' }}>{value}</strong>
        </div>
      )}

      {availableCount === 0 && (
        <p style={{ color: '#d97706', fontSize: '13px', marginTop: '12px' }}>
          No available time slots for this date. Please choose another date.
        </p>
      )}
    </div>
  )
}

function App() {
  const [page, setPage] = useState('login')
  const [role, setRole] = useState('customer')
  const [user, setUser] = useState({ name: 'Guest User', email: '' })
  const [message, setMessage] = useState('')
  const [services, setServices] = useState(initialServices)
  const [appointments, setAppointments] = useState([])
  const [activePage, setActivePage] = useState('dashboard')
  const [selectedService, setSelectedService] = useState('')
  const [appointmentDate, setAppointmentDate] = useState('')
  const [appointmentTime, setAppointmentTime] = useState('')

  const login = async (e) => {
    e.preventDefault()
    setMessage('')

    const data = new FormData(e.target)

    try {
      const response = await api.login({
        email: data.get('email'),
        password: data.get('password'),
      })

      if (!response?.token || !response?.user) {
        throw new Error('Invalid login response from server.')
      }

      localStorage.setItem('token', response.token)

      const loggedUser = response.user
      const userRole = String(loggedUser.role || 'CUSTOMER').toLowerCase()

      setUser({
        name: loggedUser.name,
        email: loggedUser.email,
      })
      setRole(userRole)
      setActivePage('dashboard')
      setPage('dashboard')
    } catch (error) {
      setMessage(error.message || 'Login failed. Please try again.')
    }
  }

  const register = async (e) => {
    e.preventDefault()
    setMessage('')

    const data = new FormData(e.target)

    if (data.get('password') !== data.get('confirmPassword')) {
      setMessage('Passwords do not match.')
      return
    }

    try {
      await api.register({
        name: data.get('name'),
        email: data.get('email'),
        phone: data.get('phone'),
        password: data.get('password'),
      })

      setPage('login')
      setMessage('Account created successfully. Please sign in.')
    } catch (error) {
      setMessage(error.message || 'Registration failed. Please try again.')
    }
  }

  const logout = async () => {
    try {
      if (localStorage.getItem('token')) {
        await api.logout()
      }
    } catch (error) {
      console.error('Logout request failed:', error.message)
    } finally {
      localStorage.removeItem('token')
      setUser({ name: 'Guest User', email: '' })
      setRole('customer')
      setPage('login')
      setActivePage('dashboard')
      setMessage('')
      setAppointments([])
    }
  }

  const bookAppointment = (e) => {
    e.preventDefault()

    if (!selectedService || !appointmentDate || !appointmentTime) {
      setMessage('Please select a service, date, and time.')
      return
    }

    if (!/^\d{2}:\d{2}$/.test(appointmentTime)) {
      setMessage('Please select a valid appointment time.')
      return
    }

    const localToday = getLocalDateString()

    if (appointmentDate < localToday) {
      setMessage('Please select today or a future date.')
      return
    }

    const selectedDateTime = new Date(`${appointmentDate}T${appointmentTime}`)

    if (selectedDateTime <= new Date()) {
      setMessage('Please select a future time.')
      return
    }

    const service = services.find((item) => item.id === Number(selectedService))

    if (!service) {
      setMessage('The selected service is not available.')
      return
    }

    const conflict = appointments.some(
      (appointment) =>
        appointment.date === appointmentDate &&
        appointment.time === appointmentTime &&
        appointment.status !== 'CANCELLED'
    )

    if (conflict) {
      setMessage('This time slot has already been booked. Please choose another time.')
      return
    }

    const newAppointment = {
      id: Date.now(),
      customer: user.name,
      service: service.name,
      date: appointmentDate,
      time: appointmentTime,
      status: 'PENDING',
    }

    setAppointments((previous) => [...previous, newAppointment])
    setSelectedService('')
    setAppointmentDate('')
    setAppointmentTime('')
    setMessage('Appointment added to the demo list successfully.')
    setActivePage('appointments')
  }

  const updateStatus = (id, status) => {
    setAppointments((previous) =>
      previous.map((appointment) =>
        appointment.id === id ? { ...appointment, status } : appointment
      )
    )
  }

  const cancelAppointment = (id) => {
    setAppointments((previous) =>
      previous.map((appointment) =>
        appointment.id === id
          ? { ...appointment, status: 'CANCELLED' }
          : appointment
      )
    )
  }

  const addService = (e) => {
    e.preventDefault()
    const data = new FormData(e.target)

    const newService = {
      id: Date.now(),
      name: data.get('name'),
      duration: data.get('duration'),
      price: Number(data.get('price')),
      active: true,
    }

    setServices((previous) => [...previous, newService])
    e.target.reset()
    setMessage('Service added to the demo list.')
  }

  const customerAppointments = appointments.filter(
    (item) => item.customer === user.name
  )

  const visibleAppointments = role === 'customer' ? customerAppointments : appointments

  const pendingCount = visibleAppointments.filter(
    (item) => item.status === 'PENDING'
  ).length

  const completedCount = visibleAppointments.filter(
    (item) => item.status === 'COMPLETED'
  ).length

  if (page === 'login' || page === 'register') {
    return (
      <div className="auth-page">
        <div className="auth-decoration">
          <div className="brand-mark">A</div>
          <h1>AppointmentBook</h1>
          <p>Make every appointment count.</p>
          <div className="decoration-circle circle-one"></div>
          <div className="decoration-circle circle-two"></div>
        </div>

        <div className="auth-panel">
          <div className="auth-box">
            <div className="mobile-brand">AppointmentBook</div>
            <span className="eyebrow">
              {page === 'login' ? 'WELCOME BACK' : 'GET STARTED'}
            </span>

            <h2>
              {page === 'login' ? 'Sign in to your account' : 'Create your account'}
            </h2>

            <p className="auth-description">
              {page === 'login'
                ? 'Enter your details to access your dashboard.'
                : 'Fill in your information to get started.'}
            </p>

            <form onSubmit={page === 'login' ? login : register}>
              {page === 'register' && (
                <>
                  <label>Full Name</label>
                  <input name="name" placeholder="Your full name" required />

                  <label>Phone Number</label>
                  <input name="phone" type="tel" placeholder="Your phone number" required />
                </>
              )}

              <label>Email Address</label>
              <input
                name="email"
                type="email"
                placeholder="name@example.com"
                required
              />

              <label>Password</label>
              <input
                name="password"
                type="password"
                placeholder="Enter your password"
                minLength="8"
                required
              />

              {page === 'register' && (
                <>
                  <label>Confirm Password</label>
                  <input
                    name="confirmPassword"
                    type="password"
                    placeholder="Confirm your password"
                    minLength="8"
                    required
                  />
                </>
              )}

              {page === 'login' && (
                <>
                  <label>Demo account role</label>
                  <select name="role" defaultValue="customer">
                    <option value="customer">Customer</option>
                    <option value="employee">Employee</option>
                    <option value="admin">Admin</option>
                  </select>
                  <p className="field-note">
                    Temporary role selector for frontend testing.
                  </p>
                </>
              )}

              <button className="primary-button full-button" type="submit">
                {page === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            </form>

            {message && <div className="notice">{message}</div>}

            <p className="auth-switch">
              {page === 'login'
                ? "Don't have an account?"
                : 'Already have an account?'}
              <button
                onClick={() => {
                  setPage(page === 'login' ? 'register' : 'login')
                  setMessage('')
                }}
              >
                {page === 'login' ? 'Create account' : 'Sign in'}
              </button>
            </p>
          </div>
        </div>
      </div>
    )
  }

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: '▦' },
    ...(role === 'customer'
      ? [
          { id: 'book', label: 'Book Appointment', icon: '+' },
          { id: 'appointments', label: 'My Appointments', icon: '▤' },
          { id: 'services', label: 'Available Services', icon: '◇' },
        ]
      : role === 'employee'
        ? [
            { id: 'appointments', label: 'Assigned Appointments', icon: '▤' },
            { id: 'services', label: 'Services', icon: '◇' },
          ]
        : [
            { id: 'appointments', label: 'All Appointments', icon: '▤' },
            { id: 'services', label: 'Manage Services', icon: '◇' },
            { id: 'users', label: 'Users & Employees', icon: '♙' },
          ]),
  ]

  const titleByPage = {
    dashboard: 'Dashboard',
    book: 'Book an Appointment',
    appointments: role === 'customer' ? 'My Appointments' : 'Appointments',
    services: role === 'admin' ? 'Manage Services' : 'Available Services',
    users: 'Users & Employees',
  }

  return (
    <div className="dashboard-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="small-logo">A</div>
          <span>AppointmentBook</span>
        </div>

        <div className="sidebar-caption">MAIN MENU</div>

        <nav className="sidebar-nav">
          {menuItems.map((item) => (
            <button
              key={item.id}
              className={activePage === item.id ? 'nav-item active' : 'nav-item'}
              onClick={() => {
                setActivePage(item.id)
                setMessage('')
              }}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="profile-mini">
            <div className="avatar">{user.name.charAt(0).toUpperCase()}</div>
            <div>
              <strong>{user.name}</strong>
              <span>{role}</span>
            </div>
          </div>
          <button className="logout-button" onClick={logout}>
            ↪ <span>Logout</span>
          </button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div>
            <span className="topbar-label">WORKSPACE</span>
            <h1>{titleByPage[activePage]}</h1>
          </div>
          <div className="topbar-user">
            <div className="notification-icon">♧</div>
            <div className="avatar">{user.name.charAt(0).toUpperCase()}</div>
            <div className="topbar-user-info">
              <strong>{user.name}</strong>
              <span>{role}</span>
            </div>
          </div>
        </header>

        {message && (
          <div className="notice dashboard-notice">
            {message}
            <button onClick={() => setMessage('')}>×</button>
          </div>
        )}

        {activePage === 'dashboard' && (
          <>
            <section className="welcome-banner">
              <div>
                <span className="banner-tag">YOUR SCHEDULE, SIMPLIFIED</span>
                <h2>Hello, {user.name} 👋</h2>
                <p>Manage your appointments and make the most of your time.</p>
              </div>
              {role === 'customer' && (
                <button className="banner-button" onClick={() => setActivePage('book')}>
                  + Book an appointment
                </button>
              )}
            </section>

            <section className="stats-grid">
              <StatCard icon="▤" label="Total Appointments" value={visibleAppointments.length} color="blue" />
              <StatCard icon="◷" label="Pending Appointments" value={pendingCount} color="orange" />
              <StatCard icon="✓" label="Completed Appointments" value={completedCount} color="green" />
              <StatCard icon="◇" label="Available Services" value={services.filter((s) => s.active).length} color="purple" />
            </section>

            <section className="content-card">
              <div className="section-title">
                <div>
                  <h3>Recent Appointments</h3>
                  <p>Keep track of your latest bookings.</p>
                </div>
                <button className="text-button" onClick={() => setActivePage('appointments')}>
                  View all →
                </button>
              </div>
              <AppointmentTable
                appointments={visibleAppointments.slice(0, 5)}
                role={role}
                onStatus={updateStatus}
                onCancel={cancelAppointment}
              />
            </section>
          </>
        )}

        {activePage === 'book' && role === 'customer' && (
          <section className="content-card form-card">
            <div className="section-title">
              <div>
                <h3>Schedule a new appointment</h3>
                <p>Select a service and choose a convenient date and time.</p>
              </div>
            </div>

            <form className="booking-form" onSubmit={bookAppointment}>
              <label>Choose a service</label>
              <select
                value={selectedService}
                onChange={(e) => setSelectedService(e.target.value)}
                required
              >
                <option value="">Select a service</option>
                {services.filter((s) => s.active).map((service) => (
                  <option key={service.id} value={service.id}>
                    {service.name} — ${service.price}
                  </option>
                ))}
              </select>

              <div className="form-row">
                <div>
                  <label>Appointment Date</label>
                  <DatePicker
                    value={appointmentDate}
                    onChange={(date) => {
                      setAppointmentDate(date)
                      setAppointmentTime('')
                    }}
                  />
                </div>

                <div>
                  <label>Available Time Slots</label>
                  <TimeSlots
                    value={appointmentTime}
                    onChange={setAppointmentTime}
                    date={appointmentDate}
                    appointments={appointments}
                  />
                </div>
              </div>

              <div className="booking-note">
                Your appointment will be created with PENDING status.
              </div>

              <button className="primary-button" type="submit">
                Confirm Appointment
              </button>
            </form>
          </section>
        )}

        {activePage === 'appointments' && (
          <section className="content-card">
            <div className="section-title">
              <div>
                <h3>{role === 'customer' ? 'Your bookings' : 'Appointment records'}</h3>
                <p>Review and manage appointment status.</p>
              </div>
              {role === 'customer' && (
                <button className="primary-button" onClick={() => setActivePage('book')}>
                  + New Booking
                </button>
              )}
            </div>
            <AppointmentTable
              appointments={visibleAppointments}
              role={role}
              onStatus={updateStatus}
              onCancel={cancelAppointment}
            />
          </section>
        )}

        {activePage === 'services' && (
          <section className="content-card">
            <div className="section-title">
              <div>
                <h3>{role === 'admin' ? 'Service Management' : 'Our Services'}</h3>
                <p>
                  {role === 'admin'
                    ? 'Manage the services offered by your business.'
                    : 'Choose from the services available.'}
                </p>
              </div>
            </div>

            {role === 'admin' && (
              <form className="add-service-form" onSubmit={addService}>
                <input name="name" placeholder="Service name" required />
                <input name="duration" placeholder="Duration (e.g. 30 min)" required />
                <input name="price" type="number" min="0" placeholder="Price" required />
                <button className="primary-button">Add Service</button>
              </form>
            )}

            <div className="services-grid">
              {services.filter((s) => s.active).map((service) => (
                <div className="service-card" key={service.id}>
                  <div className="service-icon">◇</div>
                  <h3>{service.name}</h3>
                  <p>Professional service tailored to your needs.</p>
                  <div className="service-details">
                    <span>◷ {service.duration}</span>
                    <strong>${service.price}</strong>
                  </div>
                  {role === 'customer' && (
                    <button
                      className="primary-button full-button"
                      onClick={() => {
                        setSelectedService(String(service.id))
                        setActivePage('book')
                      }}
                    >
                      Book this service
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {activePage === 'users' && role === 'admin' && (
          <section className="content-card">
            <div className="section-title">
              <div>
                <h3>Users & Employees</h3>
                <p>User management will be connected to the backend API.</p>
              </div>
            </div>
            <div className="empty-state">
              <div className="empty-symbol">♙</div>
              <h3>User Management</h3>
              <p>Employee and customer records will appear here when the API is connected.</p>
            </div>
          </section>
        )}

        <footer className="page-footer">
          AppointmentBook <span>•</span> Appointment Management System
        </footer>
      </main>
    </div>
  )
}

function StatCard({ icon, label, value, color }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${color}`}>{icon}</div>
      <div>
        <p>{label}</p>
        <h2>{value}</h2>
      </div>
    </div>
  )
}

function AppointmentTable({ appointments, role, onStatus, onCancel }) {
  if (appointments.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-symbol">▤</div>
        <h3>No appointments yet</h3>
        <p>Your appointments will appear here once they are booked.</p>
      </div>
    )
  }

  return (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>Service</th>
            {role !== 'customer' && <th>Customer</th>}
            <th>Date</th>
            <th>Time</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {appointments.map((appointment) => (
            <tr key={appointment.id}>
              <td className="service-cell">{appointment.service}</td>
              {role !== 'customer' && <td>{appointment.customer}</td>}
              <td>{appointment.date}</td>
              <td>{appointment.time}</td>
              <td>
                <span className={`status ${appointment.status.toLowerCase()}`}>
                  {appointment.status}
                </span>
              </td>
              <td>
                {role === 'customer' && appointment.status === 'PENDING' && (
                  <button
                    className="action-link cancel-link"
                    onClick={() => onCancel(appointment.id)}
                  >
                    Cancel
                  </button>
                )}

                {role !== 'customer' && appointment.status === 'PENDING' && (
                  <div className="action-group">
                    <button className="action-link" onClick={() => onStatus(appointment.id, 'CONFIRMED')}>
                      Confirm
                    </button>
                    <button className="action-link" onClick={() => onStatus(appointment.id, 'COMPLETED')}>
                      Complete
                    </button>
                  </div>
                )}

                {role !== 'customer' && appointment.status === 'CONFIRMED' && (
                  <button className="action-link" onClick={() => onStatus(appointment.id, 'COMPLETED')}>
                    Complete
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default App