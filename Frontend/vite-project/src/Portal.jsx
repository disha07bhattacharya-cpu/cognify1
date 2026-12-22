import { useEffect, useMemo, useState } from 'react'
import { api, getErrorMessage } from './api'

function ApiState({ loading, error, onRetry }) {
  if (loading) return <div className="portal-message" role="status">Loading your learning space…</div>
  if (error) {
    return (
      <div className="portal-message portal-error" role="alert">
        <p>{error}</p>
        {onRetry && <button className="button button-outline" type="button" onClick={onRetry}>Try again</button>}
      </div>
    )
  }
  return null
}

function PortalPage({ eyebrow, title, description, actions, children }) {
  return (
    <main className="portal-main">
      <div className="portal-heading">
        <div>
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          <h1>{title}</h1>
          {description && <p>{description}</p>}
        </div>
        {actions && <div className="portal-heading-actions">{actions}</div>}
      </div>
      {children}
    </main>
  )
}

function EmptyState({ title, text, action }) {
  return (
    <div className="portal-empty">
      <span aria-hidden="true">✳</span>
      <h2>{title}</h2>
      <p>{text}</p>
      {action}
    </div>
  )
}

function CourseTile({ course, onOpen, detail = 'Open course' }) {
  return (
    <article className="portal-course">
      <div className="portal-course-art">
        {course.thumbnail ? <img src={course.thumbnail} alt="" loading="lazy" /> : <span>{course.category || 'Course'}</span>}
        <span className="portal-course-level">{course.level || 'beginner'}</span>
      </div>
      <div className="portal-course-copy">
        <span className="course-category">{course.category}</span>
        <h3>{course.title}</h3>
        <p>{course.description}</p>
        <div className="portal-course-actions">
          <strong>{Number(course.price) > 0 ? `₹${Number(course.price).toLocaleString('en-IN')}` : 'Free'}</strong>
          <button className="text-link" type="button" onClick={() => onOpen(course)}>{detail} →</button>
        </div>
      </div>
    </article>
  )
}

function DashboardPage({ user, onNavigate, onCourseSelect }) {
  const [dashboard, setDashboard] = useState(null)
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const isInstructor = user.role === 'instructor' || user.role === 'admin'

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      setError('')
      try {
        if (isInstructor) {
          const [dashboardResult, courseResult] = await Promise.all([
            api('/api/dashboard/instructor'),
            api('/api/courses/mine'),
          ])
          if (active) {
            setDashboard(dashboardResult.dashboard)
            setCourses(courseResult.courses || [])
          }
        } else {
          const result = await api('/api/enrollments/my-courses')
          if (active) setCourses((result.enrollments || []).map((item) => item.course).filter(Boolean))
        }
      } catch (requestError) {
        if (active) setError(getErrorMessage(requestError))
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [isInstructor, retry])

  return (
    <PortalPage
      eyebrow={isInstructor ? 'Your teaching space' : 'Your learning space'}
      title={`Welcome back, ${user.name.split(' ')[0]}.`}
      description={isInstructor ? 'A clear view of your courses and learners.' : 'Pick up where you left off, or find something new to learn.'}
      actions={
        <button className="button button-primary" type="button" onClick={() => onNavigate(isInstructor ? 'manage' : 'my-learning')}>
          {isInstructor ? 'Manage courses' : 'My learning'} <span aria-hidden="true">→</span>
        </button>
      }
    >
      <ApiState loading={loading} error={error} onRetry={() => setRetry((value) => value + 1)} />
      {!loading && !error && isInstructor && dashboard && (
        <div className="metric-grid">
          {[
            ['Courses', dashboard.totalCourses],
            ['Learners', dashboard.totalEnrollments],
            ['Lessons', dashboard.totalVideos],
            ['Quizzes', dashboard.totalQuizzes],
          ].map(([label, count]) => (
            <div className="metric-card" key={label}><span>{label}</span><strong>{count}</strong></div>
          ))}
        </div>
      )}
      {!loading && !error && (
        <section className="portal-section">
          <div className="portal-section-heading">
            <div><p className="eyebrow">{isInstructor ? 'Your library' : 'Keep your momentum'}</p><h2>{isInstructor ? 'Your courses' : 'Continue learning'}</h2></div>
            <button className="text-link" type="button" onClick={() => onNavigate(isInstructor ? 'manage' : 'my-learning')}>View all →</button>
          </div>
          {courses.length ? (
            <div className="portal-course-grid">
              {courses.slice(0, 3).map((course) => (
                <CourseTile key={course._id} course={course} onOpen={isInstructor ? () => onNavigate('manage') : (selected) => onCourseSelect(selected, true)} detail={isInstructor ? 'Manage' : 'Continue'} />
              ))}
            </div>
          ) : (
            <EmptyState
              title={isInstructor ? 'Your first course starts here.' : 'Your learning journey is ready.'}
              text={isInstructor ? 'Create a course, add lessons, and share it with learners.' : 'Explore the course collection and enroll to get started.'}
              action={<button className="button button-primary" type="button" onClick={() => onNavigate(isInstructor ? 'manage' : 'home')}>{isInstructor ? 'Create a course' : 'Explore courses'} →</button>}
            />
          )}
        </section>
      )}
    </PortalPage>
  )
}

function CourseDetailPage({ course: initialCourse, user, onNavigate, onRequireAuth, onNotice }) {
  const [course, setCourse] = useState(initialCourse)
  const [videos, setVideos] = useState([])
  const [enrolled, setEnrolled] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    if (!initialCourse?._id) return undefined
    const controller = new AbortController()
    let active = true

    async function load() {
      setLoading(true)
      setError('')
      try {
        const [courseResult, videoResult] = await Promise.all([
          api(`/api/courses/${initialCourse._id}`, { signal: controller.signal }),
          api(`/api/videos/course/${initialCourse._id}`, { signal: controller.signal }),
        ])
        if (active) {
          setCourse(courseResult.course)
          setVideos(videoResult.videos || [])
        }
        if (user?.role === 'student') {
          const enrollment = await api(`/api/enrollments/check/${initialCourse._id}`, { signal: controller.signal })
          if (active) setEnrolled(enrollment.isEnrolled)
        }
      } catch (requestError) {
        if (active && requestError.name !== 'AbortError') setError(getErrorMessage(requestError))
      } finally {
        if (active) setLoading(false)
      }
    }

    load()
    return () => {
      active = false
      controller.abort()
    }
  }, [initialCourse, user?.role, retry])

  async function enroll() {
    if (!user) {
      onRequireAuth()
      return
    }
    if (user.role !== 'student') {
      onNotice('Only student accounts can enroll in courses.', 'error')
      return
    }
    setBusy(true)
    try {
      if (Number(course.price) > 0) {
        const result = await api('/api/payments/create-order', {
          method: 'POST',
          body: { amount: Number(course.price), courseId: course._id },
        })
        onNotice(`Payment order ${result.order?.id || 'created'}. The backend does not yet expose payment verification or paid enrollment.`, 'info')
        return
      }
      await api(`/api/enrollments/${course._id}`, { method: 'POST' })
      setEnrolled(true)
      onNotice('You’re enrolled. Enjoy the course!')
    } catch (requestError) {
      onNotice(getErrorMessage(requestError), 'error')
    } finally {
      setBusy(false)
    }
  }

  if (!initialCourse?._id) return <PortalPage title="Course details"><EmptyState title="Choose a course first." text="Browse the course collection to see course details." /></PortalPage>
  if (loading) return <PortalPage title="Course details"><ApiState loading /></PortalPage>
  if (error) return <PortalPage title="Course details"><ApiState error={error} onRetry={() => setRetry((value) => value + 1)} /></PortalPage>
  if (!course) return <PortalPage title="Course not found"><button className="text-link" type="button" onClick={() => onNavigate('home')}>Back to courses</button></PortalPage>

  return (
    <PortalPage
      eyebrow={`${course.category} · ${course.level}`}
      title={course.title}
      description={course.description}
      actions={
        enrolled
          ? <button className="button button-primary" type="button" onClick={() => onNavigate('learning', course)}>Continue learning →</button>
          : <button className="button button-primary" type="button" disabled={busy} onClick={enroll}>{busy ? 'Please wait…' : Number(course.price) > 0 ? `Create payment order · ₹${Number(course.price).toLocaleString('en-IN')}` : 'Enroll for free →'}</button>
      }
    >
      <div className="course-detail-layout">
        <div className="course-detail-art">
          {course.thumbnail ? <img src={course.thumbnail} alt="" /> : <span>{course.category}</span>}
        </div>
        <div className="course-detail-info">
          <p className="eyebrow">A little more about this course</p>
          <h2>Learn at your own pace.</h2>
          <p>{course.description}</p>
          <dl>
            <div><dt>Level</dt><dd>{course.level}</dd></div>
            <div><dt>Instructor</dt><dd>{course.instructor?.name || 'Cognify instructor'}</dd></div>
            <div><dt>Lessons</dt><dd>{videos.length}</dd></div>
            <div><dt>Price</dt><dd>{Number(course.price) > 0 ? `₹${Number(course.price).toLocaleString('en-IN')}` : 'Free'}</dd></div>
          </dl>
        </div>
      </div>
      <section className="portal-section">
        <div className="portal-section-heading"><div><p className="eyebrow">Inside the course</p><h2>Lesson outline</h2></div></div>
        {videos.length ? (
          <ol className="lesson-outline">
            {videos.map((video, index) => <li key={video._id}><span>{String(index + 1).padStart(2, '0')}</span><div><strong>{video.title}</strong><p>{video.description || 'A lesson in this course'}</p></div><span>{Math.round((video.duration || 0) / 60)} min</span></li>)}
          </ol>
        ) : <p className="muted-copy">Lessons will appear here when the instructor adds them.</p>}
        {Number(course.price) > 0 && !enrolled && <p className="integration-note">The current payment API creates an order only. It has no checkout verification or paid-enrollment endpoint yet.</p>}
      </section>
    </PortalPage>
  )
}

function MyLearningPage({ onCourseSelect, onNavigate }) {
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    let active = true
    api('/api/enrollments/my-courses')
      .then((result) => { if (active) setCourses((result.enrollments || []).map((item) => item.course).filter(Boolean)) })
      .catch((requestError) => { if (active) setError(getErrorMessage(requestError)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [retry])

  return (
    <PortalPage eyebrow="Your learning space" title="My learning" description="Your courses, all in one place.">
      <ApiState loading={loading} error={error} onRetry={() => { setLoading(true); setRetry((value) => value + 1) }} />
      {!loading && !error && (courses.length ? (
        <div className="portal-course-grid">
          {courses.map((course) => <CourseTile key={course._id} course={course} onOpen={(item) => onCourseSelect(item, true)} detail="Continue learning" />)}
        </div>
      ) : (
        <EmptyState title="A fresh start is a good start." text="You haven’t enrolled in a course yet. Find a topic that sparks your curiosity." action={<button className="button button-primary" type="button" onClick={() => onNavigate('home')}>Browse courses →</button>} />
      ))}
    </PortalPage>
  )
}

function LearningPage({ course, onNavigate, onNotice }) {
  const [videos, setVideos] = useState([])
  const [currentVideo, setCurrentVideo] = useState(null)
  const [progress, setProgress] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    if (!course?._id) return undefined
    let active = true
    async function load() {
      setLoading(true)
      setError('')
      try {
        const [videoResult, progressResult] = await Promise.all([
          api(`/api/videos/course/${course._id}`),
          api(`/api/progress/${course._id}`),
        ])
        const items = videoResult.videos || []
        if (active) {
          setVideos(items)
          setProgress(progressResult.progress)
          setCurrentVideo(items[0] || null)
        }
      } catch (requestError) {
        if (active) setError(getErrorMessage(requestError))
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [course, retry])

  const completedIds = useMemo(
    () => new Set((progress?.completedVideos || []).map((video) => String(video?._id || video))),
    [progress],
  )

  async function markComplete() {
    if (!currentVideo) return
    try {
      const result = await api('/api/progress/complete', {
        method: 'POST',
        body: { courseId: course._id, videoId: currentVideo._id },
      })
      setProgress(result.progress)
      onNotice('Lesson marked complete.')
    } catch (requestError) {
      onNotice(getErrorMessage(requestError), 'error')
    }
  }

  async function selectVideo(video) {
    try {
      const result = await api(`/api/videos/${video._id}`)
      setCurrentVideo(result.video)
    } catch (requestError) {
      onNotice(getErrorMessage(requestError), 'error')
    }
  }

  if (!course?._id) return <PortalPage title="Course lessons"><EmptyState title="Open a course to start learning." text="Your lessons will be ready when you choose a course from My learning." /></PortalPage>

  return (
    <PortalPage
      eyebrow="Your classroom"
      title={course?.title || 'Course lessons'}
      description="Take it one lesson at a time. Your progress is saved as you go."
      actions={<button className="button button-outline" type="button" onClick={() => onNavigate('my-learning')}>← My learning</button>}
    >
      <ApiState loading={loading} error={error} onRetry={() => { setLoading(true); setRetry((value) => value + 1) }} />
      {!loading && !error && (
        <>
          <div className="progress-card">
            <div><span>Course progress</span><strong>{progress?.percentage || 0}%</strong></div>
            <div className="progress-track"><span style={{ width: `${progress?.percentage || 0}%` }} /></div>
            <small>{progress?.completedCount || 0} of {progress?.totalVideos || videos.length} lessons complete</small>
          </div>
          <div className="learning-layout">
            <section className="lesson-player">
              {currentVideo?.videoUrl ? (
                <video key={currentVideo._id} src={currentVideo.videoUrl} controls playsInline />
              ) : (
                <div className="video-placeholder"><span>✳</span><p>{currentVideo ? 'This lesson has no video attached.' : 'Lessons will appear here when they are added.'}</p></div>
              )}
              {currentVideo && <div className="lesson-player-copy"><div><p className="eyebrow">Now learning</p><h2>{currentVideo.title}</h2><p>{currentVideo.description}</p></div><button className="button button-primary" type="button" disabled={completedIds.has(String(currentVideo._id))} onClick={markComplete}>{completedIds.has(String(currentVideo._id)) ? 'Completed ✓' : 'Mark complete'}</button></div>}
            </section>
            <aside className="lesson-list">
              <p className="eyebrow">Course lessons <span>{videos.length}</span></p>
              {videos.map((video, index) => (
                <button className={currentVideo?._id === video._id ? 'lesson-item is-active' : 'lesson-item'} type="button" key={video._id} onClick={() => selectVideo(video)}>
                  <span className="lesson-index">{completedIds.has(String(video._id)) ? '✓' : String(index + 1).padStart(2, '0')}</span>
                  <span><strong>{video.title}</strong><small>{Math.round((video.duration || 0) / 60)} min</small></span>
                </button>
              ))}
            </aside>
          </div>
          <div className="learning-tools">
            <section><p className="eyebrow">Keep your thoughts</p><h2>Course notes</h2><NotesManager course={course} activeVideo={currentVideo} onNotice={onNotice} /></section>
            <section className="tool-shortcuts"><p className="eyebrow">Check what you know</p><h2>Practice with a quiz</h2><p>Browse quizzes for this course and see how much you’ve learned.</p><button className="button button-outline" type="button" onClick={() => onNavigate('quizzes')}>Open quizzes →</button></section>
          </div>
        </>
      )}
    </PortalPage>
  )
}

function NotesManager({ course: initialCourse, activeVideo, onNotice }) {
  const [notes, setNotes] = useState([])
  const [courses, setCourses] = useState(initialCourse ? [initialCourse] : [])
  const [courseId, setCourseId] = useState(initialCourse?._id || '')
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(null)
  const [retry, setRetry] = useState(0)
  const courseFilter = initialCourse?._id

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      setError('')
      try {
        const [noteResult, courseResult] = await Promise.all([
          api('/api/notes'),
          courseFilter
            ? Promise.resolve({ courses: [initialCourse] })
            : api('/api/enrollments/my-courses'),
        ])
        if (active) {
          setNotes(noteResult.notes || [])
          if (!courseFilter) setCourses((courseResult.enrollments || []).map((item) => item.course).filter(Boolean))
        }
      } catch (requestError) {
        if (active) setError(getErrorMessage(requestError))
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [courseFilter, initialCourse, retry])

  const visibleNotes = courseFilter ? notes.filter((note) => String(note.course?._id || note.course) === String(courseFilter)) : notes

  async function createNote(event) {
    event.preventDefault()
    try {
      const result = await api('/api/notes', {
        method: 'POST',
        body: { title, content, course: courseId, ...(activeVideo?._id ? { video: activeVideo._id } : {}) },
      })
      setNotes((items) => [result.note, ...items])
      setTitle('')
      setContent('')
      onNotice('Note saved.')
    } catch (requestError) {
      onNotice(getErrorMessage(requestError), 'error')
    }
  }

  async function saveNote(note) {
    try {
      const result = await api(`/api/notes/${note._id}`, { method: 'PUT', body: { title: editing.title, content: editing.content } })
      setNotes((items) => items.map((item) => item._id === note._id ? result.note : item))
      setEditing(null)
      onNotice('Note updated.')
    } catch (requestError) {
      onNotice(getErrorMessage(requestError), 'error')
    }
  }

  async function editNote(note) {
    try {
      const result = await api(`/api/notes/${note._id}`)
      setEditing({ _id: note._id, title: result.note.title, content: result.note.content })
    } catch (requestError) {
      onNotice(getErrorMessage(requestError), 'error')
    }
  }

  async function deleteNote(note) {
    if (!window.confirm(`Delete “${note.title}”?`)) return
    try {
      await api(`/api/notes/${note._id}`, { method: 'DELETE' })
      setNotes((items) => items.filter((item) => item._id !== note._id))
      onNotice('Note deleted.')
    } catch (requestError) {
      onNotice(getErrorMessage(requestError), 'error')
    }
  }

  return (
    <div className="notes-manager">
      <ApiState loading={loading} error={error} onRetry={() => { setLoading(true); setRetry((value) => value + 1) }} />
      {!loading && !error && (
        <>
          {courses.length > 0 && !courseFilter && (
            <label className="field-label">Course
              <select value={courseId} onChange={(event) => setCourseId(event.target.value)} required>
                <option value="">Choose a course</option>
                {courses.map((course) => <option value={course._id} key={course._id}>{course.title}</option>)}
              </select>
            </label>
          )}
          {(!courseFilter && courses.length === 0) ? (
            <p className="muted-copy">Enroll in a course before creating course notes.</p>
          ) : (
            <form className="note-form" onSubmit={createNote}>
              <label className="field-label">Note title<input required maxLength="120" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="A thought worth keeping" /></label>
              <label className="field-label">Your note<textarea required rows="3" value={content} onChange={(event) => setContent(event.target.value)} placeholder="Write down what clicked…" /></label>
              <button className="button button-primary" type="submit" disabled={!courseFilter && !courseId}>Save note</button>
            </form>
          )}
          <div className="note-list">
            {visibleNotes.map((note) => (
              <article className="note-card" key={note._id}>
                {editing?._id === note._id ? (
                  <>
                    <label className="field-label">Title<input value={editing.title} onChange={(event) => setEditing({ ...editing, title: event.target.value })} /></label>
                    <label className="field-label">Note<textarea rows="3" value={editing.content} onChange={(event) => setEditing({ ...editing, content: event.target.value })} /></label>
                    <div className="row-actions"><button className="text-link" type="button" onClick={() => saveNote(note)}>Save</button><button className="text-link" type="button" onClick={() => setEditing(null)}>Cancel</button></div>
                  </>
                ) : (
                  <>
                    <div><span className="course-category">{note.course?.title || courses.find((item) => item._id === note.course)?.title || 'Course note'}</span><h3>{note.title}</h3><p>{note.content}</p>{note.video?.title && <small>Lesson: {note.video.title}</small>}</div>
                    <div className="row-actions"><button className="text-link" type="button" onClick={() => editNote(note)}>Edit</button><button className="text-link danger-link" type="button" onClick={() => deleteNote(note)}>Delete</button></div>
                  </>
                )}
              </article>
            ))}
            {visibleNotes.length === 0 && <p className="muted-copy">Your saved notes will show up here.</p>}
          </div>
        </>
      )}
    </div>
  )
}

const blankQuestion = () => ({ questionText: '', options: ['', '', '', ''], correctAnswer: '', marks: 1 })

function QuizEditor({ initialQuiz, courses, onSave, onCancel }) {
  const [title, setTitle] = useState(initialQuiz?.title || '')
  const [description, setDescription] = useState(initialQuiz?.description || '')
  const [course, setCourse] = useState(initialQuiz?.course?._id || initialQuiz?.course || '')
  const [questions, setQuestions] = useState(initialQuiz?.questions?.map((question) => ({ ...question, options: [...question.options] })) || [blankQuestion()])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  function updateQuestion(index, field, value) {
    setQuestions((items) => items.map((question, itemIndex) => itemIndex === index ? { ...question, [field]: value } : question))
  }

  function updateOption(questionIndex, optionIndex, value) {
    setQuestions((items) => items.map((question, itemIndex) => {
      if (itemIndex !== questionIndex) return question
      return { ...question, options: question.options.map((option, current) => current === optionIndex ? value : option) }
    }))
  }

  async function submit(event) {
    event.preventDefault()
    const valid = questions.every((question) => question.questionText.trim() && question.options.filter((option) => option.trim()).length >= 2 && question.options.includes(question.correctAnswer))
    if (!valid) {
      setError('Add a question, at least two options, and choose one of those options as the correct answer.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await onSave({ title, description, course, questions: questions.map((question) => ({ ...question, options: question.options.map((option) => option.trim()).filter(Boolean), marks: Number(question.marks) || 1 })) })
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="portal-form quiz-editor" onSubmit={submit}>
      {error && <p className="form-error" role="alert">{error}</p>}
      <label className="field-label">Quiz title<input required value={title} onChange={(event) => setTitle(event.target.value)} /></label>
      <label className="field-label">Description<textarea rows="2" value={description} onChange={(event) => setDescription(event.target.value)} /></label>
      <label className="field-label">Course<select required value={course} onChange={(event) => setCourse(event.target.value)}><option value="">Choose a course</option>{courses.map((item) => <option key={item._id} value={item._id}>{item.title}</option>)}</select></label>
      {questions.map((question, index) => (
        <fieldset className="question-editor" key={index}>
          <legend>Question {index + 1}</legend>
          <label className="field-label">Question<input required value={question.questionText} onChange={(event) => updateQuestion(index, 'questionText', event.target.value)} /></label>
          <div className="option-grid">{question.options.map((option, optionIndex) => <label className="field-label" key={optionIndex}>Option {optionIndex + 1}<input value={option} onChange={(event) => updateOption(index, optionIndex, event.target.value)} /></label>)}</div>
          <label className="field-label">Correct answer<select required value={question.correctAnswer} onChange={(event) => updateQuestion(index, 'correctAnswer', event.target.value)}><option value="">Choose correct option</option>{question.options.filter(Boolean).map((option) => <option key={option} value={option}>{option}</option>)}</select></label>
          <label className="field-label">Marks<input min="1" type="number" value={question.marks} onChange={(event) => updateQuestion(index, 'marks', event.target.value)} /></label>
          {questions.length > 1 && <button className="text-link danger-link" type="button" onClick={() => setQuestions((items) => items.filter((_, itemIndex) => itemIndex !== index))}>Remove question</button>}
        </fieldset>
      ))}
      <div className="row-actions">
        <button className="text-link" type="button" onClick={() => setQuestions((items) => [...items, blankQuestion()])}>+ Add question</button>
        <button className="button button-primary" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save quiz'}</button>
        <button className="button button-outline" type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}

function QuizCard({ quiz, canManage, onEdit, onDelete }) {
  const [expanded, setExpanded] = useState(false)
  const [detail, setDetail] = useState(quiz)
  const [answers, setAnswers] = useState({})
  const [score, setScore] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function toggle() {
    if (!expanded && !detail.questions) {
      setLoading(true)
      try {
        const result = await api(`/api/quizzes/${quiz._id}`)
        setDetail(result.quiz)
      } catch (requestError) {
        setError(getErrorMessage(requestError))
        return
      } finally {
        setLoading(false)
      }
    }
    setExpanded((value) => !value)
  }

  function grade() {
    const earned = (detail.questions || []).reduce((total, question, index) => total + (answers[index] === question.correctAnswer ? Number(question.marks) || 1 : 0), 0)
    const total = (detail.questions || []).reduce((sum, question) => sum + (Number(question.marks) || 1), 0)
    setScore({ earned, total })
  }

  return (
    <article className="quiz-card">
      <div className="quiz-card-head"><div><span className="course-category">{detail.course?.title || 'Course quiz'}</span><h3>{detail.title}</h3><p>{detail.description || 'A quick check-in on what you’ve learned.'}</p></div><button className="text-link" type="button" onClick={toggle}>{expanded ? 'Close' : 'Take quiz'} →</button></div>
      {canManage && <div className="row-actions quiz-management"><button className="text-link" type="button" onClick={() => onEdit(detail)}>Edit</button><button className="text-link danger-link" type="button" onClick={() => onDelete(detail)}>Delete</button></div>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {expanded && <div className="quiz-questions">{loading ? <p>Loading quiz…</p> : (detail.questions || []).map((question, index) => <fieldset className="quiz-question" key={question._id || index}><legend>{index + 1}. {question.questionText}</legend>{question.options.map((option) => <label key={option}><input type="radio" name={`${quiz._id}-${index}`} checked={answers[index] === option} onChange={() => { setAnswers((value) => ({ ...value, [index]: option })); setScore(null) }} />{option}</label>)}{score && <small className={answers[index] === question.correctAnswer ? 'answer-correct' : 'answer-incorrect'}>{question.correctAnswer === answers[index] ? 'Correct' : `Answer: ${question.correctAnswer}`}</small>}</fieldset>)}<div className="quiz-submit"><button className="button button-primary" type="button" onClick={grade} disabled={!detail.questions?.length}>Check answers</button>{score && <strong>Score: {score.earned} / {score.total}</strong>}</div></div>}
    </article>
  )
}

function QuizzesPage({ user, onNotice }) {
  const [quizzes, setQuizzes] = useState([])
  const [courses, setCourses] = useState([])
  const [editing, setEditing] = useState(undefined)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const canManage = user.role === 'instructor' || user.role === 'admin'

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      setError('')
      try {
        const [quizResult, courseResult] = await Promise.all([
          api('/api/quizzes'),
          canManage ? api('/api/courses/mine') : api('/api/enrollments/my-courses'),
        ])
        if (active) {
          const availableCourses = canManage
            ? courseResult.courses || []
            : (courseResult.enrollments || []).map((item) => item.course).filter(Boolean)
          const availableIds = new Set(availableCourses.map((item) => String(item._id)))
          setCourses(availableCourses)
          setQuizzes(canManage
            ? quizResult.quizzes || []
            : (quizResult.quizzes || []).filter((item) => availableIds.has(String(item.course?._id || item.course))))
        }
      } catch (requestError) {
        if (active) setError(getErrorMessage(requestError))
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [canManage, retry])

  async function saveQuiz(data) {
    if (editing?._id) {
      const result = await api(`/api/quizzes/${editing._id}`, { method: 'PUT', body: data })
      setQuizzes((items) => items.map((item) => item._id === editing._id ? result.quiz : item))
      onNotice('Quiz updated.')
    } else {
      const result = await api('/api/quizzes', { method: 'POST', body: data })
      setQuizzes((items) => [result.quiz, ...items])
      onNotice('Quiz created.')
    }
    setEditing(undefined)
  }

  async function deleteQuiz(quiz) {
    if (!window.confirm(`Delete “${quiz.title}”?`)) return
    try {
      await api(`/api/quizzes/${quiz._id}`, { method: 'DELETE' })
      setQuizzes((items) => items.filter((item) => item._id !== quiz._id))
      onNotice('Quiz deleted.')
    } catch (requestError) {
      onNotice(getErrorMessage(requestError), 'error')
    }
  }

  return (
    <PortalPage eyebrow="A little practice" title="Quizzes" description="Test your understanding and keep the learning active." actions={canManage && <button className="button button-primary" type="button" onClick={() => setEditing(null)}>Create quiz +</button>}>
      <ApiState loading={loading} error={error} onRetry={() => { setLoading(true); setRetry((value) => value + 1) }} />
      {!loading && !error && editing !== undefined && <div className="portal-panel"><div className="portal-section-heading"><div><p className="eyebrow">{editing ? 'Edit quiz' : 'New assessment'}</p><h2>{editing ? 'Make it even better.' : 'Create a quiz'}</h2></div></div><QuizEditor initialQuiz={editing} courses={courses} onSave={saveQuiz} onCancel={() => setEditing(undefined)} /></div>}
      {!loading && !error && quizzes.length === 0 && editing === undefined && <EmptyState title="No quizzes yet." text="Quizzes for your courses will show up here." />}
      {!loading && !error && quizzes.length > 0 && editing === undefined && <div className="quiz-list">{quizzes.map((quiz) => {
        const ownerId = quiz.createdBy?._id || quiz.createdBy
        const userId = user._id || user.id
        return <QuizCard key={quiz._id} quiz={quiz} canManage={canManage && (user.role === 'admin' || String(ownerId) === String(userId))} onEdit={setEditing} onDelete={deleteQuiz} />
      })}</div>}
    </PortalPage>
  )
}

function VideoManager({ course }) {
  const [videos, setVideos] = useState([])
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [order, setOrder] = useState(1)
  const [file, setFile] = useState(null)
  const [editing, setEditing] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    let active = true
    api(`/api/videos/course/${course._id}`)
      .then((result) => { if (active) setVideos(result.videos || []) })
      .catch((requestError) => { if (active) setError(getErrorMessage(requestError)) })
    return () => { active = false }
  }, [course._id, retry])

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const data = new FormData()
      data.set('title', title)
      data.set('description', description)
      data.set('order', String(order))
      if (file) data.set('video', file)
      if (editing) {
        const result = await api(`/api/videos/${editing._id}`, { method: 'PUT', body: data })
        setVideos((items) => items.map((item) => item._id === editing._id ? result.video : item))
      } else {
        if (!file) throw new Error('Choose a video to upload.')
        const result = await api(`/api/videos/${course._id}/upload`, { method: 'POST', body: data })
        setVideos((items) => [...items, result.video].sort((a, b) => a.order - b.order))
      }
      setTitle('')
      setDescription('')
      setOrder(videos.length + 1)
      setFile(null)
      setEditing(null)
      event.target.reset()
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  async function remove(video) {
    if (!window.confirm(`Delete lesson “${video.title}”?`)) return
    try {
      await api(`/api/videos/${video._id}`, { method: 'DELETE' })
      setVideos((items) => items.filter((item) => item._id !== video._id))
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    }
  }

  return (
    <div className="video-manager">
      <div className="portal-section-heading"><div><p className="eyebrow">Course content</p><h3>Lessons <span>{videos.length}</span></h3></div></div>
      {error && <div className="form-error" role="alert">{error} <button type="button" className="text-link" onClick={() => { setError(''); setRetry((value) => value + 1) }}>Retry</button></div>}
      <form className="video-upload-form" onSubmit={submit}>
        <label className="field-label">Lesson title<input required value={title} onChange={(event) => setTitle(event.target.value)} /></label>
        <label className="field-label">Description<input value={description} onChange={(event) => setDescription(event.target.value)} /></label>
        <label className="field-label">Order<input min="1" type="number" value={order} onChange={(event) => setOrder(event.target.value)} /></label>
        <label className="field-label">Video file <input type="file" accept="video/*,.mkv" onChange={(event) => setFile(event.target.files?.[0] || null)} /><small>Up to 100 MB. Cloudinary must be configured.</small></label>
        <div className="row-actions"><button className="button button-primary" disabled={busy} type="submit">{busy ? 'Saving…' : editing ? 'Update lesson' : 'Upload lesson'}</button>{editing && <button className="button button-outline" type="button" onClick={() => { setEditing(null); setTitle(''); setDescription(''); setFile(null) }}>Cancel</button>}</div>
      </form>
      <ol className="managed-video-list">{videos.map((video) => <li key={video._id}><span>{video.order}</span><strong>{video.title}</strong><div className="row-actions"><button className="text-link" type="button" onClick={() => { setEditing(video); setTitle(video.title); setDescription(video.description || ''); setOrder(video.order); setFile(null) }}>Edit</button><button className="text-link danger-link" type="button" onClick={() => remove(video)}>Delete</button></div></li>)}</ol>
    </div>
  )
}

const emptyCourse = { title: '', description: '', category: '', price: '0', level: 'beginner', thumbnail: '', isPublished: false }

function CourseManager() {
  const [courses, setCourses] = useState([])
  const [form, setForm] = useState(null)
  const [videoCourse, setVideoCourse] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    let active = true
    api('/api/courses/mine')
      .then((result) => { if (active) setCourses(result.courses || []) })
      .catch((requestError) => { if (active) setError(getErrorMessage(requestError)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [retry])

  function editCourse(course) {
    setForm(course ? { ...course, instructor: undefined, price: String(course.price), isPublished: Boolean(course.isPublished) } : { ...emptyCourse })
    setVideoCourse(null)
  }

  async function saveCourse(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const data = { ...form, price: Number(form.price), isPublished: Boolean(form.isPublished) }
      const result = form._id
        ? await api(`/api/courses/${form._id}`, { method: 'PUT', body: data })
        : await api('/api/courses/create', { method: 'POST', body: data })
      setCourses((items) => form._id ? items.map((item) => item._id === form._id ? result.course : item) : [result.course, ...items])
      setForm(null)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  async function deleteCourse(course) {
    if (!window.confirm(`Delete “${course.title}” and its course record?`)) return
    try {
      await api(`/api/courses/${course._id}`, { method: 'DELETE' })
      setCourses((items) => items.filter((item) => item._id !== course._id))
      if (videoCourse?._id === course._id) setVideoCourse(null)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    }
  }

  function updateField(key, value) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  return (
    <PortalPage eyebrow="Instructor studio" title="Your courses" description="Build a course, add its lessons, and publish when you’re ready." actions={<button className="button button-primary" type="button" onClick={() => editCourse(null)}>Create course +</button>}>
      <ApiState loading={loading} error={error} onRetry={() => { setLoading(true); setRetry((value) => value + 1) }} />
      {!loading && !error && form && (
        <form className="portal-panel portal-form" onSubmit={saveCourse}>
          <div className="portal-section-heading"><div><p className="eyebrow">{form._id ? 'Edit course' : 'New course'}</p><h2>{form._id ? 'Course details' : 'Start with the basics.'}</h2></div><button type="button" className="text-link" onClick={() => setForm(null)}>Close ×</button></div>
          <div className="form-grid">
            <label className="field-label">Course title<input required minLength="3" maxLength="100" value={form.title} onChange={(event) => updateField('title', event.target.value)} /></label>
            <label className="field-label">Category<input required value={form.category} onChange={(event) => updateField('category', event.target.value)} /></label>
            <label className="field-label">Price (INR)<input min="0" type="number" value={form.price} onChange={(event) => updateField('price', event.target.value)} /></label>
            <label className="field-label">Level<select value={form.level} onChange={(event) => updateField('level', event.target.value)}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></label>
            <label className="field-label full-field">Thumbnail URL<input type="url" value={form.thumbnail} onChange={(event) => updateField('thumbnail', event.target.value)} placeholder="https://…" /></label>
            <label className="field-label full-field">Description<textarea required rows="4" value={form.description} onChange={(event) => updateField('description', event.target.value)} /></label>
            {form._id && <label className="checkbox-field"><input type="checkbox" checked={form.isPublished} onChange={(event) => updateField('isPublished', event.target.checked)} /> Publish this course</label>}
          </div>
          <div className="row-actions"><button className="button button-primary" disabled={busy} type="submit">{busy ? 'Saving…' : 'Save course'}</button><button className="button button-outline" type="button" onClick={() => setForm(null)}>Cancel</button></div>
        </form>
      )}
      {!loading && !error && courses.length === 0 && !form && <EmptyState title="Your first course starts here." text="Create a course to start building your learning community." action={<button className="button button-primary" type="button" onClick={() => editCourse(null)}>Create course +</button>} />}
      {!loading && !error && courses.length > 0 && !form && <div className="manage-course-list">{courses.map((course) => <article className="manage-course-row" key={course._id}><div className="manage-course-cover">{course.thumbnail ? <img src={course.thumbnail} alt="" /> : <span>{course.category}</span>}</div><div className="manage-course-main"><span className={course.isPublished ? 'publish-status published' : 'publish-status'}>{course.isPublished ? 'Published' : 'Draft'}</span><h3>{course.title}</h3><p>{course.category} · {course.level} · {Number(course.price) ? `₹${Number(course.price).toLocaleString('en-IN')}` : 'Free'}</p></div><div className="row-actions"><button className="text-link" type="button" onClick={() => { setVideoCourse(course); setForm(null) }}>Lessons</button><button className="text-link" type="button" onClick={() => editCourse(course)}>Edit</button><button className="text-link danger-link" type="button" onClick={() => deleteCourse(course)}>Delete</button></div></article>)}</div>}
      {!loading && videoCourse && <section className="portal-panel"><div className="portal-section-heading"><div><p className="eyebrow">Managing lessons for</p><h2>{videoCourse.title}</h2></div><button className="text-link" type="button" onClick={() => setVideoCourse(null)}>Close ×</button></div><VideoManager course={videoCourse} /></section>}
    </PortalPage>
  )
}

function ProfilePage({ user, onUserUpdate, onNotice }) {
  const [profile, setProfile] = useState({ name: user.name, email: user.email })
  const [passwords, setPasswords] = useState({ oldPassword: '', newPassword: '' })
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    let active = true
    api('/api/auth/profile')
      .then((result) => {
        if (active) {
          setProfile({ name: result.user.name, email: result.user.email })
          onUserUpdate(result.user)
        }
      })
      .catch((requestError) => { if (active) setError(getErrorMessage(requestError)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [onUserUpdate, retry])

  async function updateAccount(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const result = await api('/api/auth/update-account', { method: 'PUT', body: profile })
      setProfile({ name: result.user.name, email: result.user.email })
      onUserUpdate(result.user)
      onNotice('Account details updated.')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  async function updatePassword(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api('/api/auth/update-password', { method: 'PUT', body: passwords })
      setPasswords({ oldPassword: '', newPassword: '' })
      onNotice('Password updated.')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  return (
    <PortalPage eyebrow="Your account" title="Profile" description="Manage your account details and password.">
      <ApiState loading={loading} error={error} onRetry={() => { setLoading(true); setRetry((value) => value + 1) }} />
      {!loading && (
        <div className="profile-grid">
          <form className="portal-panel portal-form" onSubmit={updateAccount}><p className="eyebrow">Personal details</p><h2>Make it yours.</h2><label className="field-label">Name<input required value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} /></label><label className="field-label">Email<input required type="email" value={profile.email} onChange={(event) => setProfile({ ...profile, email: event.target.value })} /></label><label className="field-label">Role<input value={user.role} disabled /></label><button className="button button-primary" disabled={busy} type="submit">Save changes</button></form>
          <form className="portal-panel portal-form" onSubmit={updatePassword}><p className="eyebrow">Account security</p><h2>Change password.</h2><label className="field-label">Current password<input required type="password" autoComplete="current-password" value={passwords.oldPassword} onChange={(event) => setPasswords({ ...passwords, oldPassword: event.target.value })} /></label><label className="field-label">New password<input required minLength="8" type="password" autoComplete="new-password" value={passwords.newPassword} onChange={(event) => setPasswords({ ...passwords, newPassword: event.target.value })} /><small>Use at least 8 characters.</small></label><button className="button button-primary" disabled={busy} type="submit">Update password</button></form>
        </div>
      )}
    </PortalPage>
  )
}

export default function Portal({ page, user, course, onNavigate, onCourseSelect, onRequireAuth, onNotice, onUserUpdate }) {
  switch (page) {
    case 'dashboard':
      return <DashboardPage user={user} onNavigate={onNavigate} onCourseSelect={onCourseSelect} />
    case 'course':
      return <CourseDetailPage course={course} user={user} onNavigate={onNavigate} onRequireAuth={onRequireAuth} onNotice={onNotice} />
    case 'my-learning':
      return <MyLearningPage onCourseSelect={onCourseSelect} onNavigate={onNavigate} />
    case 'learning':
      return <LearningPage course={course} onNavigate={onNavigate} onNotice={onNotice} />
    case 'notes':
      return <PortalNotes onNotice={onNotice} />
    case 'quizzes':
      return <QuizzesPage user={user} onNotice={onNotice} />
    case 'manage':
      return <CourseManager />
    case 'profile':
      return <ProfilePage user={user} onUserUpdate={onUserUpdate} onNotice={onNotice} />
    default:
      return <DashboardPage user={user} onNavigate={onNavigate} onCourseSelect={onCourseSelect} />
  }
}

function PortalNotes({ onNotice }) {
  return (
    <PortalPage eyebrow="Your study shelf" title="Notes" description="Keep the ideas and details you want to come back to.">
      <NotesManager onNotice={onNotice} />
    </PortalPage>
  )
}
