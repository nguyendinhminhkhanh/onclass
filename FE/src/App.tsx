import { useEffect, useState } from 'react'
import './App.css'

const API_BASE_URL = 'http://localhost:3000/api'

type SchoolClass = {
  _id: string
  name: string
  grade?: number
}

type Student = {
  _id: string
  name: string
  sex?: 'Nam' | 'Nu'
  dob?: string
  classId: string
}

type AttendanceStatus = 'present' | 'absent' | 'late'

type AttendanceRecord = {
  _id?: string
  studentId: string
  classId: string
  date: string
  status: AttendanceStatus
  reason?: string
}

type StatsOverview = {
  totalRecords: number
  presentCount: number
  absentCount: number
  lateCount: number
}

type ClassStats = StatsOverview & {
  classId: string
  className: string
  grade?: number
}

type StudentStats = StatsOverview & {
  studentId: string
  studentName: string
  sex?: string
  dob?: string
}

type AttendanceStatsResponse = {
  overview: StatsOverview
  classes: ClassStats[]
  students: StudentStats[]
  availableClasses: SchoolClass[]
}

type AttendanceResponse = {
  records: AttendanceRecord[]
  submitted: boolean
}

function App() {
  const today = new Date().toISOString().slice(0, 10)
  const monthStart = `${today.slice(0, 8)}01`

  const [currentView, setCurrentView] = useState<'attendance' | 'stats'>('attendance')
  const [classes, setClasses] = useState<SchoolClass[]>([])
  const [students, setStudents] = useState<Student[]>([])
  const [totalStudents, setTotalStudents] = useState(0)
  const [attendanceMap, setAttendanceMap] = useState<Record<string, AttendanceRecord>>({})
  const [attendanceSubmitted, setAttendanceSubmitted] = useState(false)
  const [submittedClassIds, setSubmittedClassIds] = useState<Set<string>>(new Set())
  const [selectedClassId, setSelectedClassId] = useState('')
  const [selectedDate, setSelectedDate] = useState(today)
  const [studentFile, setStudentFile] = useState<File | null>(null)
  const [importClassName, setImportClassName] = useState('')
  const [importGrade, setImportGrade] = useState('')
  const [studentImporting, setStudentImporting] = useState(false)
  const [message, setMessage] = useState('Dang tai du lieu...')
  const [saving, setSaving] = useState(false)

  const [statsFromDate, setStatsFromDate] = useState(monthStart)
  const [statsToDate, setStatsToDate] = useState(today)
  const [statsDetailClassId, setStatsDetailClassId] = useState('')
  const [statsData, setStatsData] = useState<AttendanceStatsResponse>({
    overview: {
      totalRecords: 0,
      presentCount: 0,
      absentCount: 0,
      lateCount: 0,
    },
    classes: [],
    students: [],
    availableClasses: [],
  })

  const currentStudents = students.filter((student) => student.classId === selectedClassId)
  const selectedStatsClass =
    statsData.availableClasses.find((item) => item._id === statsDetailClassId) || null

  const fetchJson = async <T,>(path: string, init?: RequestInit): Promise<T> => {
    const isFormData = init?.body instanceof FormData

    const response = await fetch(`${API_BASE_URL}${path}`, {
      headers: isFormData
        ? undefined
        : {
            'Content-Type': 'application/json',
          },
      ...init,
    })

    const result = await response.json()
    if (!response.ok || result.success === false) {
      throw new Error(result.message || 'Request failed')
    }

    return result.data as T
  }

  const loadClasses = async () => {
    const classData = await fetchJson<SchoolClass[]>('/classes')
    const sorted = [...classData].sort((a, b) =>
      (a.grade ?? 0) - (b.grade ?? 0) || a.name.localeCompare(b.name, 'vi')
    )
    setClasses(sorted)

    setSelectedClassId((current) => {
      if (current && sorted.some((item) => item._id === current)) {
        return current
      }
      return sorted[0]?._id || ''
    })
  }

  const loadStudents = async (classId: string) => {
    if (!classId) {
      setStudents([])
      return
    }

    const studentData = await fetchJson<Student[]>(`/students?classId=${classId}`)
    setStudents([...studentData].sort((a, b) => a.name.localeCompare(b.name, 'vi')))
  }

  const loadTotalStudents = async () => {
    const allStudents = await fetchJson<Student[]>('/students')
    setTotalStudents(allStudents.length)
  }

  const loadAttendance = async (classId: string, date: string) => {
    if (!classId) {
      setAttendanceMap({})
      setAttendanceSubmitted(false)
      return
    }

    const data = await fetchJson<AttendanceResponse>(
      `/attendance?classId=${classId}&date=${date}`,
    )

    const mappedRecords = data.records.reduce<Record<string, AttendanceRecord>>((accumulator, record) => {
      accumulator[record.studentId] = record
      return accumulator
    }, {})

    setAttendanceMap(mappedRecords)
    setAttendanceSubmitted(data.submitted)
  }

  const loadSubmittedClassIds = async (date: string) => {
    const ids = await fetchJson<string[]>(`/attendance/sessions?date=${date}`)
    setSubmittedClassIds(new Set(ids))
  }

  const loadStats = async (fromDate: string, toDate: string, detailClassId?: string) => {
    try {
      const params = new URLSearchParams({
        from: fromDate,
        to: toDate,
      })

      if (detailClassId) {
        params.set('detailClassId', detailClassId)
      }

      const data = await fetchJson<AttendanceStatsResponse>(`/attendance/stats?${params.toString()}`)
      setStatsData({
        ...data,
        students: [...data.students].sort((a, b) =>
          (a.studentName || '').localeCompare(b.studentName || '', 'vi')
        ),
        classes: [...data.classes].sort(
          (a, b) => (a.grade ?? 0) - (b.grade ?? 0) || a.className.localeCompare(b.className, 'vi')
        ),
        availableClasses: [...data.availableClasses].sort(
          (a, b) => (a.grade ?? 0) - (b.grade ?? 0) || a.name.localeCompare(b.name, 'vi')
        ),
      })
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Khong the tai thong ke diem danh')
    }
  }

  useEffect(() => {
    const bootstrap = async () => {
      try {
        await loadClasses()
        await loadTotalStudents()
        await loadStats(monthStart, today)
        setMessage('San sang diem danh.')
      } catch (error) {
        setMessage(error instanceof Error ? error.message : 'Khong the tai du lieu')
      }
    }

    bootstrap()
  }, [])

  useEffect(() => {
    const loadClassData = async () => {
      if (!selectedClassId) {
        setStudents([])
        setAttendanceMap({})
        return
      }

      try {
        await loadStudents(selectedClassId)
      } catch (error) {
        setMessage(error instanceof Error ? error.message : 'Khong the tai hoc sinh')
      }
    }

    loadClassData()
  }, [selectedClassId])

  useEffect(() => {
    const loadAttendanceData = async () => {
      if (!selectedClassId) {
        setAttendanceMap({})
        return
      }

      try {
        await Promise.all([
          loadAttendance(selectedClassId, selectedDate),
          loadSubmittedClassIds(selectedDate),
        ])
      } catch (error) {
        setMessage(error instanceof Error ? error.message : 'Khong the tai diem danh')
      }
    }

    loadAttendanceData()
  }, [selectedClassId, selectedDate])

  useEffect(() => {
    const selectedClass = classes.find((item) => item._id === selectedClassId)

    if (selectedClass) {
      setImportClassName(selectedClass.name)
      setImportGrade(selectedClass.grade ? String(selectedClass.grade) : '')
    }
  }, [selectedClassId, classes])

  useEffect(() => {
    if (currentView !== 'stats') {
      return
    }

    const fallbackClassId = statsDetailClassId || selectedClassId || ''
    if (fallbackClassId !== statsDetailClassId) {
      setStatsDetailClassId(fallbackClassId)
      return
    }

    loadStats(statsFromDate, statsToDate, statsDetailClassId)
  }, [currentView, statsFromDate, statsToDate, statsDetailClassId, selectedClassId])

  const updateAttendance = (studentId: string, patch: Partial<AttendanceRecord>) => {
    setAttendanceMap((currentMap) => ({
      ...currentMap,
      [studentId]: {
        ...currentMap[studentId],
        studentId,
        classId: selectedClassId,
        date: selectedDate,
        status: 'present',
        reason: '',
        ...patch,
      },
    }))
  }

  const toggleAttendance = (studentId: string, checked: boolean) => {
    updateAttendance(studentId, { status: checked ? 'present' : 'absent' })
  }

  const handleImportStudents = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!studentFile) {
      setMessage('Hay chon file Excel de import hoc sinh.')
      return
    }

    if (!selectedClassId && !importClassName.trim()) {
      setMessage('Hay chon lop hoac nhap ten lop truoc khi import.')
      return
    }

    setStudentImporting(true)

    try {
      const formData = new FormData()
      formData.append('file', studentFile)

      if (selectedClassId) {
        formData.append('classId', selectedClassId)
      } else {
        formData.append('className', importClassName.trim())

        if (importGrade.trim()) {
          formData.append('grade', importGrade.trim())
        }
      }

      const result = await fetchJson<{
        importedCount: number
        skippedCount: number
        class: SchoolClass
        classes: SchoolClass[]
        students: Student[]
      }>('/students/import', {
        method: 'POST',
        body: formData,
      })

      setClasses(result.classes)
      setSelectedClassId(result.class._id)
      setStudents(result.students)
      setTotalStudents((current) => current + result.importedCount)
      setStatsDetailClassId(result.class._id)
      setStudentFile(null)
      setImportClassName(result.class.name)
      setImportGrade(result.class.grade ? String(result.class.grade) : '')
      setMessage(
        `Da import ${result.importedCount} hoc sinh vao lop ${result.class.name}, bo qua ${result.skippedCount} hoc sinh trung.`,
      )

      await loadStats(statsFromDate, statsToDate, result.class._id)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Khong the import hoc sinh')
    } finally {
      setStudentImporting(false)
    }
  }

  const handleSaveAttendance = async () => {
    if (!selectedClassId || currentStudents.length === 0) {
      setMessage('Khong co hoc sinh de diem danh.')
      return
    }

    setSaving(true)

    try {
      const records = currentStudents.map((student) => ({
        studentId: student._id,
        status: attendanceMap[student._id]?.status || 'present',
        reason: attendanceMap[student._id]?.reason || '',
      }))

      const savedData = await fetchJson<AttendanceResponse>('/attendance', {
        method: 'PUT',
        body: JSON.stringify({
          classId: selectedClassId,
          date: selectedDate,
          records,
        }),
      })

      const mappedRecords = savedData.records.reduce<Record<string, AttendanceRecord>>((accumulator, record) => {
        accumulator[record.studentId] = record
        return accumulator
      }, {})

      setAttendanceMap(mappedRecords)
      setAttendanceSubmitted(true)
      setSubmittedClassIds((prev) => new Set([...prev, selectedClassId]))
      setMessage('Da luu diem danh.')

      // Luôn cập nhật thống kê theo lớp vừa điểm danh
      const detailClassId = selectedClassId
      setStatsDetailClassId(detailClassId)

      // Nếu ngày điểm danh nằm ngoài khoảng thống kê thì mở rộng khoảng
      const fromDate = selectedDate < statsFromDate ? selectedDate : statsFromDate
      const toDate = selectedDate > statsToDate ? selectedDate : statsToDate
      if (fromDate !== statsFromDate) setStatsFromDate(fromDate)
      if (toDate !== statsToDate) setStatsToDate(toDate)

      await loadStats(fromDate, toDate, detailClassId)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Khong the luu diem danh')
    } finally {
      setSaving(false)
    }
  }

  const formatRate = (value: number, total: number) => {
    if (!total) return '0%'
    return `${Math.round((value / total) * 100)}%`
  }

  return (
    <main className="app-shell">
      <section className="hero-panel">
        <div>
          <p className="eyebrow">OnClass Attendance</p>
          <h1>Phan mem diem danh hoc sinh</h1>
          <p className="hero-copy">
            Theo doi diem danh theo ngay, xem tong quan diem danh theo lop va chi tiet tung
            hoc sinh trong cung mot he thong.
          </p>
        </div>
        <div className="hero-stats">
          <div>
            <strong>{classes.length}</strong>
            <span>Lop hoc</span>
          </div>
          <div>
            <strong>{totalStudents}</strong>
            <span>Hoc sinh</span>
          </div>
        </div>
      </section>

      <section className="page-switcher">
        <button
          type="button"
          className={currentView === 'attendance' ? 'switch-pill active' : 'switch-pill'}
          onClick={() => setCurrentView('attendance')}
        >
          Diem danh
        </button>
        <button
          type="button"
          className={currentView === 'stats' ? 'switch-pill active' : 'switch-pill'}
          onClick={() => setCurrentView('stats')}
        >
          Thong ke
        </button>
      </section>

      {currentView === 'attendance' ? (
        <section className="workspace">
          <aside className="sidebar card">
            <div className="section-title">
              <h2>Danh sach lop hoc</h2>
              <p>{message}</p>
            </div>

            <form className="import-class-form" onSubmit={handleImportStudents}>
              <input
                value={importClassName}
                onChange={(event) => {
                  setSelectedClassId('')
                  setImportClassName(event.target.value)
                }}
                placeholder="Ten lop, vd: 10A1"
              />
              <input
                value={importGrade}
                onChange={(event) => setImportGrade(event.target.value)}
                placeholder="Khoi"
                inputMode="numeric"
              />
              <input
                type="file"
                accept=".xlsx,.xls"
                onChange={(event) => setStudentFile(event.target.files?.[0] || null)}
              />
              <button type="submit" disabled={studentImporting}>
                {studentImporting ? 'Dang them lop...' : 'Them lop'}
              </button>
            </form>

            <p className="hint-text">
              Neu chon lop ben trai, file se duoc import vao lop do. Neu nhap ten lop moi,
              he thong se tao lop roi import hoc sinh vao luon.
            </p>

            <div className="class-list">
              {classes.map((schoolClass) => {
                const isDone = submittedClassIds.has(schoolClass._id)
                return (
                  <button
                    key={schoolClass._id}
                    type="button"
                    className={[
                      'class-item',
                      schoolClass._id === selectedClassId ? 'active' : '',
                      isDone ? 'class-item-done' : '',
                    ].filter(Boolean).join(' ')}
                    onClick={() => {
                      setSelectedClassId(schoolClass._id)
                      setStatsDetailClassId(schoolClass._id)
                    }}
                  >
                    <div className="class-item-info">
                      <span>{schoolClass.name}</span>
                      <small>Khoi {schoolClass.grade || '-'}</small>
                    </div>
                    {isDone && <span className="class-done-badge">✓ Da diem danh</span>}
                  </button>
                )
              })}
            </div>
          </aside>

          <section className="main-panel">
            <div className="card">
              <div className="section-title">
                <h2>Huong dan file Excel</h2>
                <p>
                  File import hoc sinh co the dung de tao lop moi hoac bo sung vao lop dang chon.
                </p>
              </div>

              <p className="hint-text">
                Cot hop le trong Excel: <code>name</code>, <code>ho ten</code>, <code>dob</code>,
                <code> ngay sinh</code>, <code>sex</code>, <code>gioi tinh</code>.
              </p>
            </div>

            <div className="toolbar card">
              <div className="toolbar-group">
                <label htmlFor="attendance-date">Ngay diem danh</label>
                <input
                  id="attendance-date"
                  type="date"
                  value={selectedDate}
                  onChange={(event) => setSelectedDate(event.target.value)}
                />
              </div>
              {attendanceSubmitted ? (
                <div className="submitted-badge">Da diem danh</div>
              ) : (
                <button type="button" onClick={handleSaveAttendance} disabled={saving}>
                  {saving ? 'Dang luu...' : 'Luu diem danh'}
                </button>
              )}
            </div>

            <div className="card">
              <div className="section-title">
                <h2>Bang diem danh</h2>
                <p>
                  {attendanceSubmitted
                    ? 'Lop nay da duoc diem danh trong ngay hom nay. Khong the chinh sua.'
                    : selectedClassId
                    ? 'Dang hien thi danh sach hoc sinh. Tich vao o la co mat.'
                    : 'Hay chon lop hoac import file excel de co the diem danh.'}
                </p>
              </div>

              <div className="attendance-table">
                <div className="attendance-head">
                  <span>Hoc sinh</span>
                  <span>Co mat</span>
                  <span>Trang thai</span>
                </div>

                {currentStudents.length === 0 ? (
                  <div className="empty-state">Chua co hoc sinh nao trong lop nay.</div>
                ) : (
                  currentStudents.map((student) => {
                    const record = attendanceMap[student._id]
                    const dobText = student.dob
                      ? new Date(student.dob).toLocaleDateString('vi-VN')
                      : 'Chua co ngay sinh'
                    const birthdayText = `${dobText} - ${student.sex || 'Chua ro'}`
                    const statusText =
                      (record?.status || 'present') === 'present' ? 'Di hoc' : 'Vang'

                    return (
                      <div className="attendance-row" key={student._id}>
                        <div className="student-meta attendance-name">
                          <strong>{student.name}</strong>
                          <small>{birthdayText}</small>
                        </div>

                        <div className="checkbox-wrap attendance-check-cell">
                          <label className="attendance-check">
                            <input
                              type="checkbox"
                              checked={(record?.status || 'present') === 'present'}
                              disabled={attendanceSubmitted}
                              onChange={(event) =>
                                toggleAttendance(student._id, event.target.checked)
                              }
                            />
                            <span>Co mat</span>
                          </label>
                        </div>

                        <div className="attendance-status">{statusText}</div>
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          </section>
        </section>
      ) : (
        <section className="stats-layout">
          <div className="stats-toolbar card">
            <div className="stats-filter-grid">
              <div className="toolbar-group">
                <label htmlFor="stats-from">Tu ngay</label>
                <input
                  id="stats-from"
                  type="date"
                  value={statsFromDate}
                  onChange={(event) => setStatsFromDate(event.target.value)}
                />
              </div>
              <div className="toolbar-group">
                <label htmlFor="stats-to">Den ngay</label>
                <input
                  id="stats-to"
                  type="date"
                  value={statsToDate}
                  onChange={(event) => setStatsToDate(event.target.value)}
                />
              </div>
              <div className="toolbar-group">
                <label htmlFor="stats-class">Lop xem chi tiet</label>
                <select
                  id="stats-class"
                  value={statsDetailClassId}
                  onChange={(event) => setStatsDetailClassId(event.target.value)}
                >
                  <option value="">Chon lop</option>
                  {statsData.availableClasses.map((schoolClass) => (
                    <option key={schoolClass._id} value={schoolClass._id}>
                      {schoolClass.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="stats-helper-text">
                Tong quan theo lop luon hien thi tat ca lop trong khoang ngay da chon.
              </div>
            </div>
          </div>

          <div className="stats-overview-grid">
            <div className="stats-card card">
              <span>Tong ban ghi</span>
              <strong>{statsData.overview.totalRecords}</strong>
            </div>
            <div className="stats-card card">
              <span>Co mat</span>
              <strong>{statsData.overview.presentCount}</strong>
            </div>
            <div className="stats-card card">
              <span>Vang</span>
              <strong>{statsData.overview.absentCount}</strong>
            </div>
            <div className="stats-card card">
              <span>Di tre</span>
              <strong>{statsData.overview.lateCount}</strong>
            </div>
          </div>

          <div className="stats-panels">
            <div className="card stats-section">
              <div className="section-title">
                <h2>Tong quan theo lop</h2>
                <p>Bang nay luon hien thi tat ca lop trong khoang thoi gian da chon.</p>
              </div>

              <div className="stats-list">
                {statsData.classes.length === 0 ? (
                  <div className="empty-state">Chua co du lieu thong ke theo lop.</div>
                ) : (
                  statsData.classes.map((item) => (
                    <button
                      type="button"
                      className={
                        item.classId === statsDetailClassId ? 'stats-row stats-row-active' : 'stats-row'
                      }
                      key={item.classId}
                      onClick={() => setStatsDetailClassId(item.classId)}
                    >
                      <div>
                        <strong>{item.className || 'Khong ro lop'}</strong>
                        <small>
                          Khoi {item.grade || '-'} · Tong {item.totalRecords} ban ghi
                        </small>
                      </div>
                      <div className="stats-row-metrics">
                        <span>Co mat: {item.presentCount}</span>
                        <span>Vang: {item.absentCount}</span>
                        <span>Di tre: {item.lateCount}</span>
                        <span>Ty le: {formatRate(item.presentCount, item.totalRecords)}</span>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>

            <div className="card stats-section">
              <div className="section-title">
                <h2>Chi tiet tung hoc sinh</h2>
                <p>
                  {selectedStatsClass
                    ? `Thong ke hoc sinh cua lop ${selectedStatsClass.name}.`
                    : 'Hay chon mot lop trong bo loc hoac bang tong quan de xem chi tiet.'}
                </p>
              </div>

              {!statsDetailClassId ? (
                <div className="empty-state">Chon mot lop de hien thi thong ke hoc sinh.</div>
              ) : statsData.students.length === 0 ? (
                <div className="empty-state">Lop nay chua co du lieu diem danh trong khoang ngay da chon.</div>
              ) : (
                <div className="student-stats-table">
                  <div className="student-stats-head">
                    <span>Hoc sinh</span>
                    <span>Co mat</span>
                    <span>Vang</span>
                    <span>Di tre</span>
                    <span>Ti le</span>
                  </div>
                  {statsData.students.map((item) => {
                    const dobText = item.dob
                      ? new Date(item.dob).toLocaleDateString('vi-VN')
                      : 'Chua co ngay sinh'
                    const rate = formatRate(item.presentCount, item.totalRecords)
                    const rateNum = item.totalRecords ? Math.round((item.presentCount / item.totalRecords) * 100) : 0

                    return (
                      <div className="student-stats-row" key={item.studentId}>
                        <div className="student-meta">
                          <strong>{item.studentName || 'Hoc sinh'}</strong>
                          <small>{dobText} · {item.sex || 'Chua ro'}</small>
                        </div>
                        <div className="student-stats-cell student-stats-present">
                          <strong>{item.presentCount}</strong>
                          <small>buoi</small>
                        </div>
                        <div className="student-stats-cell student-stats-absent">
                          <strong>{item.absentCount}</strong>
                          <small>buoi</small>
                        </div>
                        <div className="student-stats-cell student-stats-late">
                          <strong>{item.lateCount}</strong>
                          <small>buoi</small>
                        </div>
                        <div className="student-stats-cell student-stats-rate">
                          <strong>{rate}</strong>
                          <div className="rate-bar">
                            <div className="rate-bar-fill" style={{ width: `${rateNum}%` }} />
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </section>
      )}
    </main>
  )
}

export default App
