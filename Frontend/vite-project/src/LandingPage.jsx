import { useEffect, useState } from 'react'
import { api, getErrorMessage } from './api'

const highlights = [
  {
    icon: '✳',
    title: 'Learn by doing',
    text: 'Build practical skills with lessons made for the real world.',
    color: 'lilac',
  },
  {
    icon: '↗',
    title: 'Make real progress',
    text: 'Keep your learning focused, one achievable step at a time.',
    color: 'peach',
  },
  {
    icon: '◇',
    title: 'Learn at your pace',
    text: 'Pick up where you left off and make learning fit your life.',
    color: 'mint',
  },
]

const faqs = [
  {
    question: 'Can I learn at my own pace?',
    answer:
      'Absolutely. Learn on your schedule and revisit course material whenever you need.',
  },
  {
    question: 'Are the courses suitable for beginners?',
    answer:
      'Courses include a range of levels. Check the level on each course card to find the right place to start.',
  },
  {
    question: 'How do I get started?',
    answer:
      'Browse the course catalog, find a topic that interests you, and open a course to learn more.',
  },
]

function ArrowIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
      <path d="M4 10h11m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function CourseCard({ course, index, onSelect }) {
  const instructor =
    typeof course.instructor === 'object'
      ? course.instructor?.name
      : 'Expert instructor'
  const price = Number(course.price)

  return (
    <article className={`course-card course-card-${index % 4}`}>
      <div className="course-cover">
        {course.thumbnail ? (
          <img src={course.thumbnail} alt="" loading="lazy" />
        ) : (
          <span className="cover-art" aria-hidden="true">
            <span>{course.category || 'Learning'}</span>
            <strong>{course.title}</strong>
            <i>{String(index + 1).padStart(2, '0')}</i>
          </span>
        )}
        <span className="course-level">{course.level || 'All levels'}</span>
      </div>
      <div className="course-details">
        <span className="course-category">{course.category || 'Featured course'}</span>
        <h3>{course.title}</h3>
        <p className="course-instructor">with {instructor || 'Expert instructor'}</p>
        <p className="course-description">{course.description}</p>
        <div className="course-bottom">
          <strong>{price > 0 ? `₹${price.toLocaleString('en-IN')}` : 'Free'}</strong>
          <button type="button" className="course-open" onClick={() => onSelect(course)}>
            Course details <ArrowIcon />
          </button>
        </div>
      </div>
    </article>
  )
}

export default function LandingPage({ onCourseSelect, onOpenAuth }) {
  const [courses, setCourses] = useState([])
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')
  const [requestNumber, setRequestNumber] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadCourses() {
      setStatus('loading')
      setError('')

      try {
        const params = new URLSearchParams({ limit: '12' })
        if (search) params.set('search', search)
        const result = await api(`/api/courses?${params}`, {
          signal: controller.signal,
        })

        if (!Array.isArray(result.courses)) {
          throw new Error('The course API response did not include a course list.')
        }

        setCourses(result.courses)
        setStatus('success')
      } catch (requestError) {
        if (requestError.name !== 'AbortError') {
          setError(getErrorMessage(requestError))
          setStatus('error')
        }
      }
    }

    loadCourses()
    return () => controller.abort()
  }, [search, requestNumber])

  function submitSearch(event) {
    event.preventDefault()
    setSearch(searchInput.trim())
  }

  return (
    <>
      <main>
        <section className="hero" id="home">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-dot" /> A little progress goes a long way</div>
            <h1>Make room for<br />your <em>next big thing.</em></h1>
            <p className="hero-intro">
              Thoughtful courses for curious minds. Pick a skill, find your rhythm,
              and see what you can do.
            </p>
            <div className="hero-actions">
              <a className="button button-primary" href="#courses">Find your next course <ArrowIcon /></a>
              <a className="text-link" href="#how-it-works">See how it works</a>
            </div>
            <div className="learner-note">
              <div className="avatar-stack" aria-hidden="true">
                <span>J</span><span>M</span><span>A</span><span>+</span>
              </div>
              <p><strong>A community that keeps you going</strong><br />Learn alongside people just like you.</p>
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="art-orbit orbit-one" />
            <div className="art-orbit orbit-two" />
            <div className="art-sun" />
            <div className="art-card art-card-back"><span>YOUR NEXT CHAPTER</span><b>Curiosity<br />looks good<br />on you.</b></div>
            <div className="art-card art-card-front">
              <span className="art-sparkle">✳</span>
              <span className="art-card-label">A NOTE TO SELF</span>
              <b>Start where<br />you are.</b>
              <span className="art-card-caption">Keep going from there.</span>
              <span className="art-card-stamp">✦</span>
            </div>
            <span className="art-side-note">made for your kind of curious</span>
          </div>
          <div className="hero-footnote"><span>01</span> YOUR LEARNING JOURNEY STARTS HERE</div>
        </section>

        <section className="course-section" id="courses">
          <div className="section-heading">
            <div>
              <p className="eyebrow">A good place to begin</p>
              <h2>Find something <em>interesting.</em></h2>
              <p className="section-intro">Small steps. New skills. A whole lot of possibility.</p>
            </div>
            <form className="course-search" onSubmit={submitSearch} role="search">
              <label className="sr-only" htmlFor="course-search">Search courses</label>
              <input
                id="course-search"
                type="search"
                placeholder="What would you like to learn?"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
              />
              <button type="submit" aria-label="Search courses"><ArrowIcon /></button>
            </form>
          </div>
          {status === 'loading' && (
            <div className="course-message" role="status"><span className="loading-dot" /> Finding your next course…</div>
          )}
          {status === 'error' && (
            <div className="course-message course-error" role="alert">
              <p>{error}</p>
              <button className="text-link" type="button" onClick={() => setRequestNumber((number) => number + 1)}>Try again <ArrowIcon /></button>
            </div>
          )}
          {status === 'success' && courses.length > 0 && (
            <div className="course-grid">
              {courses.map((course, index) => (
                <CourseCard key={course._id} course={course} index={index} onSelect={onCourseSelect} />
              ))}
            </div>
          )}
          {status === 'success' && courses.length === 0 && (
            <div className="course-message empty-state">
              <span className="empty-sparkle">✳</span>
              <h3>{search ? 'Nothing here just yet.' : 'Your next favorite course is on its way.'}</h3>
              <p>{search ? 'Try another search to find what you’re looking for.' : 'Check back soon for new ways to learn and grow.'}</p>
              {search && <button className="text-link" type="button" onClick={() => { setSearch(''); setSearchInput('') }}>Browse all courses <ArrowIcon /></button>}
            </div>
          )}
          <div className="catalog-note"><span>THE COURSE COLLECTION</span><span>Made for curious people, everywhere.</span></div>
        </section>

        <section className="values-section" id="how-it-works">
          <div className="values-heading">
            <p className="eyebrow">Learning, on your terms</p>
            <h2>Good things grow<br />one step at a time.</h2>
          </div>
          <div className="value-grid">
            {highlights.map((item, index) => (
              <article className={`value-card value-${item.color}`} key={item.title}>
                <span className="value-number">0{index + 1}</span>
                <span className="value-icon" aria-hidden="true">{item.icon}</span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="about-section" id="about">
          <div className="about-art">
            <span className="about-circle" />
            <span className="about-star">✳</span>
            <div className="about-note"><span>THE BEST TIME TO START?</span><b>A little<br />at a time.</b></div>
          </div>
          <div className="about-copy">
            <p className="eyebrow">A softer way forward</p>
            <h2>Learning should feel like <em>possibility.</em></h2>
            <p>We believe a new skill can open a new door. Cognify brings useful courses and a little encouragement together, so you can keep moving toward what matters to you.</p>
            <button type="button" className="text-link" onClick={() => onOpenAuth('register')}>Join the community <ArrowIcon /></button>
          </div>
        </section>

        <section className="faq-section">
          <div className="faq-heading">
            <p className="eyebrow">A few things you might wonder</p>
            <h2>Good questions.<br /><em>Honest answers.</em></h2>
          </div>
          <div className="faq-list">
            {faqs.map((faq) => (
              <details key={faq.question}>
                <summary>{faq.question}<span aria-hidden="true">+</span></summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="closing-section">
          <span className="closing-star" aria-hidden="true">✳</span>
          <p className="eyebrow">No perfect moment required</p>
          <h2>Your next chapter<br />can start <em>right here.</em></h2>
          <button className="button button-dark" type="button" onClick={() => onOpenAuth('register')}>Join Cognify <ArrowIcon /></button>
          <span className="closing-caption">Take the first small step. We’ll be here.</span>
        </section>
      </main>
    </>
  )
}
