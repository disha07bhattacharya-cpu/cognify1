import { useEffect, useState } from 'react'
import AuthPanel from './AuthPanel'
import { ApiError, api, getErrorMessage } from './api'
import LandingPage from './LandingPage'
import Portal from './Portal'
import './App.css'

function ArrowIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
      <path d="M4 10h11m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function App() {
  const [user, setUser] = useState(null)
  const [page, setPage] = useState('home')
  const [selectedCourse, setSelectedCourse] = useState(null)
  const [authMode, setAuthMode] = useState('login')
  const [authOpen, setAuthOpen] = useState(false)
  const [authDestination, setAuthDestination] = useState({ page: 'dashboard', course: null })
  const [menuOpen, setMenuOpen] = useState(false)
  const [notice, setNotice] = useState(null)
  const [authChecking, setAuthChecking] = useState(true)

  useEffect(() => {
    let active = true
    api('/api/auth/profile')
      .then((result) => { if (active) setUser(result.user) })
      .catch((error) => {
        if (active && !(error instanceof ApiError && error.status === 401)) {
          setNotice({ message: getErrorMessage(error), type: 'error' })
        }
      })
      .finally(() => { if (active) setAuthChecking(false) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!notice) return undefined
    const timer = window.setTimeout(() => setNotice(null), 6500)
    return () => window.clearTimeout(timer)
  }, [notice])

  function showNotice(message, type = 'success') {
    setNotice({ message, type })
  }

  function openAuth(mode = 'login', destination = 'dashboard', course = null) {
    setAuthMode(mode)
    setAuthDestination({ page: destination, course })
    setAuthOpen(true)
    setMenuOpen(false)
  }

  function navigate(nextPage, nextCourse) {
    const privatePages = new Set(['dashboard', 'my-learning', 'learning', 'notes', 'quizzes', 'manage', 'profile'])
    if (privatePages.has(nextPage) && !user) {
      openAuth('login', nextPage, nextCourse || null)
      return
    }

    if (nextPage === 'manage' && user?.role !== 'instructor' && user?.role !== 'admin') {
      setPage('dashboard')
      return
    }
    if (nextPage === 'learning' && nextCourse) setSelectedCourse(nextCourse)
    if (nextPage === 'course' && nextCourse) setSelectedCourse(nextCourse)
    setPage(nextPage)
    setMenuOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function selectCourse(course, continueLearning = false) {
    if (continueLearning) {
      navigate('learning', course)
      return
    }
    navigate('course', course)
  }

  function visitHome(anchor) {
    setPage('home')
    setMenuOpen(false)
    if (anchor) window.setTimeout(() => document.getElementById(anchor)?.scrollIntoView({ behavior: 'smooth' }), 0)
    else window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function signOut() {
    try {
      await api('/api/auth/logout', { method: 'POST' })
      setUser(null)
      setSelectedCourse(null)
      setPage('home')
      showNotice('You’re signed out. See you soon.')
    } catch (error) {
      showNotice(getErrorMessage(error), 'error')
    }
  }

  function finishAuth(authenticatedUser) {
    setUser(authenticatedUser)
    setAuthOpen(false)
    setSelectedCourse(authDestination.course)
    const requestedPage = authDestination.page
    const userCanManage = authenticatedUser.role === 'instructor' || authenticatedUser.role === 'admin'
    setPage(requestedPage === 'manage' && !userCanManage ? 'dashboard' : requestedPage)
    setNotice({ message: `Welcome${authenticatedUser.name ? `, ${authenticatedUser.name.split(' ')[0]}` : ''}!`, type: 'success' })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const isInstructor = user?.role === 'instructor' || user?.role === 'admin'

  return (
    <div className="site-shell">
      <header className="site-header">
        <button className="brand brand-button" type="button" onClick={() => visitHome()}>
          <span className="brand-mark">C</span>
          <span>Cognify</span>
        </button>
        <button
          className="menu-toggle"
          type="button"
          aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <span />
          <span />
        </button>
        <nav className={menuOpen ? 'main-nav is-open' : 'main-nav'} aria-label="Main navigation">
          <button type="button" onClick={() => visitHome()}>Home</button>
          {page === 'home'
            ? <a href="#courses" onClick={() => setMenuOpen(false)}>Courses</a>
            : <button type="button" onClick={() => visitHome('courses')}>Courses</button>}
          {user && (
            <>
              <button type="button" onClick={() => navigate('dashboard')}>Dashboard</button>
              {isInstructor
                ? <button type="button" onClick={() => navigate('manage')}>My courses</button>
                : <button type="button" onClick={() => navigate('my-learning')}>My learning</button>}
              <button type="button" onClick={() => navigate('quizzes')}>Quizzes</button>
              {!isInstructor && <button type="button" onClick={() => navigate('notes')}>Notes</button>}
            </>
          )}
        </nav>
        <div className="header-account">
          {user ? (
            <>
              <button className="account-chip" type="button" onClick={() => navigate('profile')}><span>{user.name?.charAt(0)?.toUpperCase() || 'E'}</span><b>{user.name?.split(' ')[0]}</b></button>
              <button className="button button-outline header-cta" type="button" onClick={signOut}>Sign out</button>
            </>
          ) : (
            <>
              <button className="button button-outline header-cta" type="button" onClick={() => openAuth('login')}>Sign in</button>
              <button className="button button-primary header-cta" type="button" onClick={() => openAuth('register')}>Join for free <ArrowIcon /></button>
            </>
          )}
        </div>
      </header>

      {notice && <div className={`app-notice notice-${notice.type}`} role={notice.type === 'error' ? 'alert' : 'status'}><span>{notice.message}</span><button type="button" aria-label="Dismiss notification" onClick={() => setNotice(null)}>×</button></div>}

      {page === 'home' && <LandingPage onCourseSelect={selectCourse} onOpenAuth={(mode) => openAuth(mode)} />}
      {page !== 'home' && page === 'course' && <Portal page={page} user={user} course={selectedCourse} onNavigate={navigate} onCourseSelect={selectCourse} onRequireAuth={() => openAuth('login', 'course', selectedCourse)} onNotice={showNotice} onUserUpdate={setUser} />}
      {page !== 'home' && page !== 'course' && user && !authChecking && <Portal page={page} user={user} course={selectedCourse} onNavigate={navigate} onCourseSelect={selectCourse} onRequireAuth={() => openAuth('login', page, selectedCourse)} onNotice={showNotice} onUserUpdate={setUser} />}
      {page !== 'home' && page !== 'course' && !user && !authChecking && (
        <main className="portal-main">
          <div className="portal-empty"><span aria-hidden="true">✳</span><h2>Sign in to continue.</h2><p>Your learning space is waiting for you.</p><button className="button button-primary" type="button" onClick={() => openAuth('login', page, selectedCourse)}>Sign in →</button></div>
        </main>
      )}
      {authChecking && page !== 'home' && page !== 'course' && <main className="portal-main"><div className="portal-message" role="status">Checking your account…</div></main>}

      <footer className="site-footer">
        <button className="brand footer-brand brand-button" type="button" onClick={() => visitHome()}>
          <span className="brand-mark">C</span><span>Cognify</span>
        </button>
        <p>A little learning can take you<br />a long way.</p>
        <nav aria-label="Footer navigation">
          <button type="button" onClick={() => visitHome('courses')}>Courses</button>
          <button type="button" onClick={() => visitHome('how-it-works')}>How it works</button>
          <button type="button" onClick={() => visitHome('about')}>Our story</button>
          {user ? <button type="button" onClick={() => navigate('profile')}>Account</button> : <button type="button" onClick={() => openAuth('register')}>Join us</button>}
        </nav>
        <div className="footer-bottom"><span>© {new Date().getFullYear()} Cognify</span><span>Made for curious minds.</span></div>
      </footer>

      {authOpen && <AuthPanel mode={authMode} onModeChange={setAuthMode} onSuccess={finishAuth} onClose={() => setAuthOpen(false)} />}
    </div>
  )
}

export default App
