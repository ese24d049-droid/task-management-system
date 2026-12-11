import { useState, useEffect } from 'react';
import api from './api';
import {
  CheckCircle2,
  Clock,
  Layers,
  Plus,
  Trash2,
  Pencil,
  LogOut,
  Search,
  User,
  ShieldCheck,
  Calendar,
  ArrowRight,
  Lock,
  Mail,
  X,
  SlidersHorizontal,
  AlertTriangle,
  UserPlus,
} from 'lucide-react';

export default function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });

  // Auth states
  const [authMode, setAuthMode] = useState('LOGIN'); // 'LOGIN' | 'REGISTER'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Navigation tab ('TASKS' | 'USERS')
  const [activeTab, setActiveTab] = useState('TASKS');

  // Dashboard & Filter states
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({ total: 0, todo: 0, inProgress: 0, done: 0, overdue: 0 });
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [assigneeFilter, setAssigneeFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('CREATED');
  const [search, setSearch] = useState('');

  // Modal states
  const [showForm, setShowForm] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [form, setForm] = useState({
    title: '',
    description: '',
    status: 'TODO',
    priority: 'MEDIUM',
    dueDate: '',
    assignedToId: '',
  });

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user, statusFilter, priorityFilter, assigneeFilter, sortBy, search]);

  const fetchData = async () => {
    try {
      const [tasksRes, statsRes, usersRes] = await Promise.all([
        api.get('/tasks', {
          params: {
            status: statusFilter,
            priority: priorityFilter,
            assigneeId: assigneeFilter,
            sort: sortBy,
            search,
          },
        }),
        api.get('/tasks/stats'),
        api.get('/auth/users'),
      ]);
      setTasks(tasksRes.data);
      setStats(statsRes.data);
      setUsers(usersRes.data);
    } catch (err) {
      if (err.response?.status === 401) handleLogout();
    }
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    setAuthError('');

    if (authMode === 'REGISTER') {
      if (password.length < 8) {
        setAuthError('Нууц үг 8-аас доошгүй тэмдэгттэй байх ёстой.');
        return;
      }
      if (password !== confirmPassword) {
        setAuthError('Нууц үг хоорондоо таарахгүй байна.');
        return;
      }
    }

    setAuthLoading(true);
    try {
      const endpoint = authMode === 'REGISTER' ? '/auth/register' : '/auth/login';
      const payload = authMode === 'REGISTER' ? { name, email, password } : { email, password };
      const res = await api.post(endpoint, payload);

      localStorage.setItem('token', res.data.access_token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      setUser(res.data.user);
    } catch (err) {
      setAuthError(err.response?.data?.message || 'Нэвтрэх мэдээлэл буруу байна');
    } finally {
      setAuthLoading(false);
    }
  };

  const quickFill = (role) => {
    setAuthMode('LOGIN');
    setAuthError('');
    if (role === 'ADMIN') {
      setEmail('admin@task.mn');
      setPassword('admin123');
    } else if (role === 'USER1') {
      setEmail('user1@task.mn');
      setPassword('user1234');
    } else {
      setEmail('user2@task.mn');
      setPassword('user1234');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setActiveTab('TASKS');
  };

  const openCreate = () => {
    setEditingTask(null);
    setForm({
      title: '',
      description: '',
      status: 'TODO',
      priority: 'MEDIUM',
      dueDate: '',
      assignedToId: user.id,
    });
    setShowForm(true);
  };

  const openEdit = (task) => {
    setEditingTask(task);
    setForm({
      title: task.title,
      description: task.description || '',
      status: task.status,
      priority: task.priority,
      dueDate: task.dueDate ? task.dueDate.split('T')[0] : '',
      assignedToId: task.assignedToId || '',
    });
    setShowForm(true);
  };

  const handleSaveTask = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        dueDate: form.dueDate || null,
        assignedToId: form.assignedToId ? Number(form.assignedToId) : null,
      };
      if (editingTask) {
        await api.patch(`/tasks/${editingTask.id}`, payload);
      } else {
        await api.post('/tasks', payload);
      }
      setShowForm(false);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Хадгалахад алдаа гарлаа');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Энэ даалгаврыг бүрмөсөн устгах уу?')) return;
    try {
      await api.delete(`/tasks/${id}`);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Устгах эрх хүрэлцэхгүй байна');
    }
  };

  const handleQuickStatus = async (task, newStatus) => {
    try {
      await api.patch(`/tasks/${task.id}`, { status: newStatus });
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Төлөв өөрчлөх эрхгүй');
    }
  };

  const handleRoleChange = async (targetUserId, newRole) => {
    try {
      await api.patch(`/auth/users/${targetUserId}/role`, { role: newRole });
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Эрх өөрчлөхөд алдаа гарлаа');
    }
  };

  // ==========================================
  // 1. AUTH VIEW (LOGIN & REGISTER)
  // ==========================================
  if (!user) {
    return (
      <div style={styles.authSplitPage}>
        <div style={styles.authBrandSide}>
          <div style={styles.brandBadge}>
            <Layers size={16} />
            <span>TASKFLOW ENTERPRISE</span>
          </div>

          <div style={{ maxWidth: 420 }}>
            <h1 style={styles.brandTitle}>
              Багийн ажлыг илүү эмх цэгцтэй, хурдтай удирд.
            </h1>
            <p style={styles.brandSub}>
              Төслийн явц, хугацаа, хариуцах эзэн болон эрхийн түвшинг нэг дороос хянах систем.
            </p>

            <div style={styles.featureList}>
              <div style={styles.featureItem}>
                <ShieldCheck size={18} color="#818cf8" />
                <span>JWT болон Bcrypt нууцлалтай RBAC эрхийн хяналт</span>
              </div>
              <div style={styles.featureItem}>
                <CheckCircle2 size={18} color="#34d399" />
                <span>Бодит цагийн MySQL өгөгдлийн сан ба Swagger API</span>
              </div>
            </div>
          </div>

          <div style={{ fontSize: 12, color: '#64748b' }}>
            NestJS • TypeORM • MySQL 8.0 • React
          </div>
        </div>

        <div style={styles.authFormSide}>
          <div style={styles.authBox}>
            <div style={styles.tabGroup}>
              <button
                type="button"
                onClick={() => { setAuthMode('LOGIN'); setAuthError(''); }}
                style={authMode === 'LOGIN' ? styles.tabActive : styles.tabInactive}
              >
                Нэвтрэх
              </button>
              <button
                type="button"
                onClick={() => { setAuthMode('REGISTER'); setAuthError(''); }}
                style={authMode === 'REGISTER' ? styles.tabActive : styles.tabInactive}
              >
                Бүртгүүлэх
              </button>
            </div>

            <h2 style={{ fontSize: 21, fontWeight: 700, color: '#0f172a', marginBottom: 6 }}>
              {authMode === 'LOGIN' ? 'Системд нэвтрэх' : 'Шинэ бүртгэл үүсгэх'}
            </h2>
            <p style={{ fontSize: 13.5, color: '#64748b', marginBottom: 20 }}>
              {authMode === 'LOGIN'
                ? 'Бүртгэлтэй имэйл болон нууц үгээ оруулна уу.'
                : 'Нууц үг 8-аас доошгүй тэмдэгттэй байна (Анхны эрх: USER).'}
            </p>

            {authError && <div style={styles.errorAlert}>{authError}</div>}

            <form onSubmit={handleAuth} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {authMode === 'REGISTER' && (
                <div>
                  <label style={styles.fieldLabel}>Бүтэн нэр *</label>
                  <div style={styles.inputIconWrap}>
                    <User size={16} color="#94a3b8" />
                    <input
                      style={styles.cleanInput}
                      placeholder="Жишээ: Болд-Эрдэнэ"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                </div>
              )}

              <div>
                <label style={styles.fieldLabel}>Имэйл хаяг *</label>
                <div style={styles.inputIconWrap}>
                  <Mail size={16} color="#94a3b8" />
                  <input
                    style={styles.cleanInput}
                    type="email"
                    placeholder="name@task.mn"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <label style={styles.fieldLabel}>Нууц үг *</label>
                <div style={styles.inputIconWrap}>
                  <Lock size={16} color="#94a3b8" />
                  <input
                    style={styles.cleanInput}
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              {authMode === 'REGISTER' && (
                <div>
                  <label style={styles.fieldLabel}>Нууц үг давтах *</label>
                  <div style={styles.inputIconWrap}>
                    <Lock size={16} color="#94a3b8" />
                    <input
                      style={styles.cleanInput}
                      type="password"
                      placeholder="••••••••"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>
              )}

              <button style={styles.submitBtn} type="submit" disabled={authLoading}>
                <span>{authLoading ? 'Түр хүлээнэ үү...' : authMode === 'LOGIN' ? 'Үргэлжлүүлэх' : 'Бүртгүүлэх'}</span>
                <ArrowRight size={16} />
              </button>
            </form>

            {authMode === 'LOGIN' && (
              <div style={styles.quickAccessCard}>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 8 }}>
                  Туршилтын эрхээр хурдан бөглөх:
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
                  <button type="button" onClick={() => quickFill('ADMIN')} style={styles.demoChip}>
                    <ShieldCheck size={13} color="#4f46e5" />
                    <span>Admin</span>
                  </button>
                  <button type="button" onClick={() => quickFill('USER1')} style={styles.demoChip}>
                    <User size={13} color="#0284c7" />
                    <span>User 1</span>
                  </button>
                  <button type="button" onClick={() => quickFill('USER2')} style={styles.demoChip}>
                    <User size={13} color="#059669" />
                    <span>User 2</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // 2. DASHBOARD & TASKS VIEW
  // ==========================================
  const completionRate = stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 0;

  return (
    <div style={styles.appShell}>
      {/* Navbar */}
      <nav style={styles.navbar}>
        <div style={styles.navInner}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={styles.logoMark}>
                <Layers size={18} color="#fff" />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 16, color: '#0f172a' }}>TaskFlow</div>
                <div style={{ fontSize: 11, color: '#64748b' }}>Ажлын удирдлага</div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 6 }}>
              <button
                onClick={() => setActiveTab('TASKS')}
                style={activeTab === 'TASKS' ? styles.navTabActive : styles.navTab}
              >
                Даалгаврууд
              </button>
              {user.role === 'ADMIN' && (
                <button
                  onClick={() => setActiveTab('USERS')}
                  style={activeTab === 'USERS' ? styles.navTabActive : styles.navTab}
                >
                  Хэрэглэгчид ({users.length})
                </button>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={styles.userPill}>
              {user.role === 'ADMIN' ? (
                <ShieldCheck size={15} color="#4f46e5" />
              ) : (
                <User size={15} color="#0284c7" />
              )}
              <span style={{ fontWeight: 600, fontSize: 13, color: '#1e293b' }}>{user.name}</span>
              <span style={styles.roleTag}>{user.role}</span>
            </div>

            <button onClick={handleLogout} style={styles.ghostBtn}>
              <LogOut size={15} />
              <span>Гарах</span>
            </button>
          </div>
        </div>
      </nav>

      <main style={styles.mainContent}>
        {activeTab === 'USERS' && user.role === 'ADMIN' ? (
          /* ADMIN USERS MANAGEMENT VIEW */
          <div>
            <div style={styles.pageHeader}>
              <div>
                <h1 style={{ fontSize: 22, fontWeight: 700, color: '#0f172a' }}>Хэрэглэгчийн удирдлага</h1>
                <p style={{ fontSize: 13.5, color: '#64748b', marginTop: 4 }}>
                  Системд бүртгэлтэй хэрэглэгчдийн жагсаалт болон эрхийн тохиргоо
                </p>
              </div>
            </div>

            <div style={styles.tableCard}>
              <table style={styles.table}>
                <thead>
                  <tr style={styles.trHead}>
                    <th style={styles.th}>ID</th>
                    <th style={styles.th}>Нэр</th>
                    <th style={styles.th}>Имэйл хаяг</th>
                    <th style={styles.th}>Бүртгүүлсэн огноо</th>
                    <th style={styles.th}>Системийн эрх</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} style={styles.trBody}>
                      <td style={styles.td}>#{u.id}</td>
                      <td style={{ ...styles.td, fontWeight: 600, color: '#0f172a' }}>{u.name}</td>
                      <td style={styles.td}>{u.email}</td>
                      <td style={styles.td}>{new Date(u.createdAt).toLocaleDateString('mn-MN')}</td>
                      <td style={styles.td}>
                        <select
                          style={styles.roleSelect}
                          value={u.role}
                          disabled={u.id === user.id}
                          onChange={(e) => handleRoleChange(u.id, e.target.value)}
                        >
                          <option value="USER">USER</option>
                          <option value="ADMIN">ADMIN</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* TASKS & DASHBOARD VIEW */
          <>
            <div style={styles.pageHeader}>
              <div>
                <h1 style={{ fontSize: 23, fontWeight: 700, color: '#0f172a' }}>Хяналтын самбар</h1>
                <p style={{ fontSize: 13.5, color: '#64748b', marginTop: 4 }}>
                  {user.role === 'ADMIN'
                    ? 'Нийт системийн статистик болон бүх даалгаврын удирдлага'
                    : 'Таны үүсгэсэн болон танд хуваарилагдсан даалгаврууд'}
                </p>
              </div>

              <button onClick={openCreate} style={styles.primaryActionBtn}>
                <Plus size={17} />
                <span>Шинэ даалгавар</span>
              </button>
            </div>

            {/* 5 KPI Cards (Including Overdue per FR-09) */}
            <div style={styles.kpiGrid}>
              <KpiCard
                label="Нийт даалгавар"
                value={stats.total}
                sub={`Гүйцэтгэл: ${completionRate}%`}
                icon={<Layers size={18} color="#4f46e5" />}
                accent="#eef2ff"
              />
              <KpiCard
                label="Хийх (TODO)"
                value={stats.todo}
                sub="Хүлээгдэж буй"
                icon={<Clock size={18} color="#d97706" />}
                accent="#fef3c7"
              />
              <KpiCard
                label="Хийгдэж буй"
                value={stats.inProgress}
                sub="Идэвхтэй"
                icon={<SlidersHorizontal size={18} color="#7c3aed" />}
                accent="#ede9fe"
              />
              <KpiCard
                label="Дууссан (DONE)"
                value={stats.done}
                sub="Хаагдсан"
                icon={<CheckCircle2 size={18} color="#059669" />}
                accent="#d1fae5"
              />
              <KpiCard
                label="Хугацаа хэтэрсэн"
                value={stats.overdue}
                sub="Дуусаагүй хоцорсон"
                icon={<AlertTriangle size={18} color="#dc2626" />}
                accent="#fee2e2"
              />
            </div>

            {/* Search & Multi-Filter Toolbar (FR-08) */}
            <div style={styles.filterBar}>
              <div style={styles.searchField}>
                <Search size={16} color="#94a3b8" />
                <input
                  style={styles.searchInput}
                  placeholder="Гарчиг, тайлбараар хайх..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                {search && (
                  <button onClick={() => setSearch('')} style={styles.clearIconBtn}>
                    <X size={14} />
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <select style={styles.filterSelect} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                  <option value="ALL">Бүх төлөв</option>
                  <option value="TODO">TODO</option>
                  <option value="IN_PROGRESS">IN_PROGRESS</option>
                  <option value="DONE">DONE</option>
                </select>

                <select style={styles.filterSelect} value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
                  <option value="ALL">Бүх зэрэглэл</option>
                  <option value="HIGH">Өндөр (HIGH)</option>
                  <option value="MEDIUM">Дунд (MEDIUM)</option>
                  <option value="LOW">Бага (LOW)</option>
                </select>

                <select style={styles.filterSelect} value={assigneeFilter} onChange={(e) => setAssigneeFilter(e.target.value)}>
                  <option value="ALL">Бүх хариуцагч</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>

                <select style={styles.filterSelect} value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                  <option value="CREATED">Шинэ нь эхэндээ</option>
                  <option value="DUE_DATE">Дуусах хугацаагаар</option>
                </select>
              </div>
            </div>

            {/* Tasks Grid */}
            <div style={styles.cardsGrid}>
              {tasks.length === 0 ? (
                <div style={styles.emptyState}>
                  <Layers size={30} color="#cbd5e1" style={{ marginBottom: 8 }} />
                  <div style={{ fontWeight: 600, color: '#334155', marginBottom: 4 }}>Даалгавар олдсонгүй</div>
                  <div style={{ fontSize: 13, color: '#94a3b8' }}>Шинэ даалгавар үүсгэх эсвэл шүүлтүүрээ өөрчилнө үү.</div>
                </div>
              ) : (
                tasks.map((task) => {
                  const canEditOrDelete = user.role === 'ADMIN' || task.createdById === user.id;
                  const isOverdue =
                    task.status !== 'DONE' && task.dueDate && new Date(task.dueDate) < new Date();

                  return (
                    <div key={task.id} style={styles.taskCard}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                            <span style={priorityStyle(task.priority)}>
                              {task.priority === 'HIGH' ? 'Өндөр' : task.priority === 'MEDIUM' ? 'Дунд' : 'Бага'}
                            </span>
                            {isOverdue && <span style={styles.overdueBadge}>Хугацаа хэтэрсэн</span>}
                          </div>
                          <span style={{ fontSize: 11, color: '#94a3b8', fontWeight: 500 }}>#{task.id}</span>
                        </div>

                        <h3 style={styles.taskTitle}>{task.title}</h3>
                        <p style={styles.taskDesc}>{task.description || 'Нэмэлт тайлбар оруулаагүй.'}</p>
                      </div>

                      <div>
                        <div style={styles.metaBlock}>
                          <div style={styles.metaItem}>
                            <User size={13} color="#4f46e5" />
                            <span>
                              Хариуцагч: <strong>{task.assignedTo?.name || 'Тодорхойгүй'}</strong>
                            </span>
                          </div>
                          <div style={styles.metaItem}>
                            <UserPlus size={13} color="#64748b" />
                            <span>Үүсгэсэн: {task.createdBy?.name || 'Админ'}</span>
                          </div>
                          {task.dueDate && (
                            <div style={styles.metaItem}>
                              <Calendar size={13} color={isOverdue ? '#dc2626' : '#64748b'} />
                              <span style={{ color: isOverdue ? '#dc2626' : '#64748b' }}>
                                Дуусах: {new Date(task.dueDate).toLocaleDateString('mn-MN')}
                              </span>
                            </div>
                          )}
                        </div>

                        <div style={styles.cardBottom}>
                          <select
                            style={statusDropdown(task.status)}
                            value={task.status}
                            onChange={(e) => handleQuickStatus(task, e.target.value)}
                          >
                            <option value="TODO">Хийх (TODO)</option>
                            <option value="IN_PROGRESS">Хийгдэж буй</option>
                            <option value="DONE">Дууссан</option>
                          </select>

                          {canEditOrDelete ? (
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button onClick={() => openEdit(task)} style={styles.actionIconBtn} title="Засах">
                                <Pencil size={14} color="#475569" />
                              </button>
                              <button onClick={() => handleDelete(task.id)} style={styles.deleteIconBtn} title="Устгах">
                                <Trash2 size={14} color="#dc2626" />
                              </button>
                            </div>
                          ) : (
                            <span style={{ fontSize: 11, color: '#94a3b8' }}>Зөвхөн төлөв өөрчилнө</span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}
      </main>

      {/* Create / Edit Modal */}
      {showForm && (
        <div style={styles.modalBackdrop}>
          <div style={styles.modalPanel}>
            <div style={styles.modalHeader}>
              <h3 style={{ fontSize: 17, fontWeight: 700, color: '#0f172a' }}>
                {editingTask ? 'Даалгавар шинэчлэх' : 'Шинэ даалгавар үүсгэх'}
              </h3>
              <button onClick={() => setShowForm(false)} style={styles.clearIconBtn}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveTask} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={styles.fieldLabel}>Даалгаврын нэр *</label>
                <input
                  style={styles.modalInput}
                  placeholder="Жишээ: Login page хөгжүүлэх"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                />
              </div>

              <div>
                <label style={styles.fieldLabel}>Тайлбар</label>
                <textarea
                  style={{ ...styles.modalInput, minHeight: 80, resize: 'vertical' }}
                  placeholder="Дэлгэрэнгүй тайлбар..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={styles.fieldLabel}>Чухал зэрэг (Priority)</label>
                  <select
                    style={styles.modalInput}
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value })}
                  >
                    <option value="LOW">Бага (LOW)</option>
                    <option value="MEDIUM">Дунд (MEDIUM)</option>
                    <option value="HIGH">Өндөр (HIGH)</option>
                  </select>
                </div>

                <div>
                  <label style={styles.fieldLabel}>Дуусах хугацаа (Due date)</label>
                  <input
                    style={styles.modalInput}
                    type="date"
                    value={form.dueDate}
                    onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: editingTask ? '1fr 1fr' : '1fr', gap: 12 }}>
                <div>
                  <label style={styles.fieldLabel}>Хариуцагч сонгох</label>
                  <select
                    style={styles.modalInput}
                    value={form.assignedToId}
                    onChange={(e) => setForm({ ...form, assignedToId: e.target.value })}
                  >
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} (ID: {u.id})
                      </option>
                    ))}
                  </select>
                </div>

                {editingTask && (
                  <div>
                    <label style={styles.fieldLabel}>Төлөв</label>
                    <select
                      style={styles.modalInput}
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value })}
                    >
                      <option value="TODO">TODO</option>
                      <option value="IN_PROGRESS">IN_PROGRESS</option>
                      <option value="DONE">DONE</option>
                    </select>
                  </div>
                )}
              </div>

              <div style={styles.modalFooter}>
                <button type="button" onClick={() => setShowForm(false)} style={styles.ghostBtn}>
                  Цуцлах
                </button>
                <button type="submit" style={styles.primaryActionBtn}>
                  Хадгалах
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function KpiCard({ label, value, sub, icon, accent }) {
  return (
    <div style={styles.kpiCard}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12.5, fontWeight: 500, color: '#64748b' }}>{label}</span>
        <div style={{ ...styles.kpiIconBox, background: accent }}>{icon}</div>
      </div>
      <div style={{ fontSize: 26, fontWeight: 700, color: '#0f172a', margin: '8px 0 4px' }}>{value}</div>
      <div style={{ fontSize: 11.5, color: '#94a3b8' }}>{sub}</div>
    </div>
  );
}

const priorityStyle = (p) => ({
  fontSize: 11,
  fontWeight: 600,
  padding: '3px 9px',
  borderRadius: 6,
  background: p === 'HIGH' ? '#fef2f2' : p === 'MEDIUM' ? '#fffbeb' : '#f0f9ff',
  color: p === 'HIGH' ? '#dc2626' : p === 'MEDIUM' ? '#d97706' : '#0284c7',
  border: `1px solid ${p === 'HIGH' ? '#fecaca' : p === 'MEDIUM' ? '#fde68a' : '#bae6fd'}`,
});

const statusDropdown = (s) => ({
  padding: '6px 10px',
  borderRadius: 7,
  border: `1px solid ${s === 'DONE' ? '#a7f3d0' : s === 'IN_PROGRESS' ? '#ddd6fe' : '#e2e8f0'}`,
  fontSize: 12,
  fontWeight: 600,
  cursor: 'pointer',
  outline: 'none',
  background: s === 'DONE' ? '#ecfdf5' : s === 'IN_PROGRESS' ? '#f5f3ff' : '#f8fafc',
  color: s === 'DONE' ? '#047857' : s === 'IN_PROGRESS' ? '#6d28d9' : '#334155',
});

const styles = {
  authSplitPage: {
    minHeight: '100vh',
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
    background: '#ffffff',
  },
  authBrandSide: {
    background: 'linear-gradient(145deg, #0f172a 0%, #1e1b4b 100%)',
    color: '#f8fafc',
    padding: '48px 56px',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
  },
  brandBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 8,
    background: 'rgba(255,255,255,0.08)',
    border: '1px solid rgba(255,255,255,0.12)',
    padding: '6px 12px',
    borderRadius: 8,
    fontSize: 12,
    fontWeight: 600,
    width: 'fit-content',
  },
  brandTitle: { fontSize: 32, fontWeight: 700, lineHeight: 1.25, marginBottom: 16 },
  brandSub: { fontSize: 15, lineHeight: 1.6, color: '#94a3b8', marginBottom: 32 },
  featureList: { display: 'flex', flexDirection: 'column', gap: 14 },
  featureItem: { display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, color: '#cbd5e1' },
  authFormSide: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '40px 24px',
    background: '#f8fafc',
  },
  authBox: {
    width: '100%',
    maxWidth: 410,
    background: '#ffffff',
    padding: 32,
    borderRadius: 16,
    border: '1px solid #e2e8f0',
    boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.05)',
  },
  tabGroup: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    background: '#f1f5f9',
    padding: 4,
    borderRadius: 10,
    marginBottom: 20,
  },
  tabActive: {
    background: '#ffffff',
    color: '#0f172a',
    border: 'none',
    padding: '8px 0',
    borderRadius: 8,
    fontWeight: 600,
    fontSize: 13,
    cursor: 'pointer',
    boxShadow: '0 1px 2px rgba(0,0,0,0.06)',
  },
  tabInactive: {
    background: 'transparent',
    color: '#64748b',
    border: 'none',
    padding: '8px 0',
    borderRadius: 8,
    fontWeight: 500,
    fontSize: 13,
    cursor: 'pointer',
  },
  fieldLabel: { display: 'block', fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 5 },
  inputIconWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    background: '#ffffff',
    border: '1px solid #cbd5e1',
    borderRadius: 10,
    padding: '0 12px',
  },
  cleanInput: {
    border: 'none',
    outline: 'none',
    width: '100%',
    padding: '10px 0',
    fontSize: 14,
    color: '#0f172a',
    background: 'transparent',
  },
  submitBtn: {
    marginTop: 4,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    background: '#4f46e5',
    color: '#ffffff',
    border: 'none',
    borderRadius: 10,
    padding: '12px 16px',
    fontWeight: 600,
    fontSize: 14,
    cursor: 'pointer',
  },
  errorAlert: {
    background: '#fef2f2',
    border: '1px solid #fecaca',
    color: '#b91c1c',
    padding: '10px 12px',
    borderRadius: 8,
    fontSize: 13,
    marginBottom: 14,
  },
  quickAccessCard: { marginTop: 20, paddingTop: 16, borderTop: '1px solid #f1f5f9' },
  demoChip: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: '8px 6px',
    borderRadius: 8,
    border: '1px solid #e2e8f0',
    background: '#f8fafc',
    color: '#334155',
    fontSize: 12,
    fontWeight: 600,
    cursor: 'pointer',
  },
  appShell: { minHeight: '100vh', background: '#f8fafc' },
  navbar: { background: '#ffffff', borderBottom: '1px solid #e2e8f0', position: 'sticky', top: 0, zIndex: 20 },
  navInner: {
    maxWidth: 1180,
    margin: '0 auto',
    padding: '14px 24px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },
  logoMark: {
    width: 34,
    height: 34,
    borderRadius: 9,
    background: '#4f46e5',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTab: {
    background: 'transparent',
    border: 'none',
    padding: '7px 14px',
    borderRadius: 8,
    fontSize: 13.5,
    fontWeight: 500,
    color: '#64748b',
    cursor: 'pointer',
  },
  navTabActive: {
    background: '#eef2ff',
    border: 'none',
    padding: '7px 14px',
    borderRadius: 8,
    fontSize: 13.5,
    fontWeight: 600,
    color: '#4f46e5',
    cursor: 'pointer',
  },
  userPill: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    background: '#f8fafc',
    border: '1px solid #e2e8f0',
    padding: '6px 12px',
    borderRadius: 99,
  },
  roleTag: {
    fontSize: 10,
    fontWeight: 700,
    background: '#eef2ff',
    color: '#4f46e5',
    padding: '2px 7px',
    borderRadius: 99,
  },
  mainContent: { maxWidth: 1180, margin: '0 auto', padding: '26px 24px 60px' },
  pageHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 16,
    marginBottom: 22,
  },
  primaryActionBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 7,
    background: '#4f46e5',
    color: '#ffffff',
    border: 'none',
    borderRadius: 10,
    padding: '10px 18px',
    fontWeight: 600,
    fontSize: 14,
    cursor: 'pointer',
    boxShadow: '0 1px 2px rgba(79, 70, 229, 0.25)',
  },
  ghostBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    background: '#ffffff',
    color: '#475569',
    border: '1px solid #e2e8f0',
    borderRadius: 9,
    padding: '8px 14px',
    fontWeight: 600,
    fontSize: 13,
    cursor: 'pointer',
  },
  kpiGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))',
    gap: 14,
    marginBottom: 22,
  },
  kpiCard: {
    background: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: 14,
    padding: 18,
    boxShadow: '0 1px 2px rgba(15, 23, 42, 0.03)',
  },
  kpiIconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  searchField: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    background: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: 10,
    padding: '0 12px',
    minWidth: 260,
    flex: '1 1 280px',
  },
  searchInput: {
    border: 'none',
    outline: 'none',
    width: '100%',
    padding: '10px 0',
    fontSize: 14,
    color: '#0f172a',
    background: 'transparent',
  },
  filterSelect: {
    padding: '9px 12px',
    borderRadius: 9,
    border: '1px solid #e2e8f0',
    background: '#ffffff',
    color: '#334155',
    fontSize: 13,
    fontWeight: 500,
    cursor: 'pointer',
  },
  cardsGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(335px, 1fr))', gap: 16 },
  taskCard: {
    background: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: 14,
    padding: 20,
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.03)',
  },
  overdueBadge: {
    fontSize: 10.5,
    fontWeight: 600,
    padding: '3px 8px',
    borderRadius: 6,
    background: '#fef2f2',
    color: '#dc2626',
    border: '1px solid #fecaca',
  },
  taskTitle: { fontSize: 16, fontWeight: 600, color: '#0f172a', marginBottom: 6, lineHeight: 1.4 },
  taskDesc: { fontSize: 13.5, color: '#64748b', lineHeight: 1.5, marginBottom: 14 },
  metaBlock: { display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 14, fontSize: 12, color: '#64748b' },
  metaItem: { display: 'flex', alignItems: 'center', gap: 6 },
  cardBottom: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 14,
    borderTop: '1px solid #f1f5f9',
  },
  actionIconBtn: {
    background: '#f8fafc',
    border: '1px solid #e2e8f0',
    borderRadius: 7,
    padding: 7,
    cursor: 'pointer',
    display: 'flex',
  },
  deleteIconBtn: {
    background: '#fef2f2',
    border: '1px solid #fecaca',
    borderRadius: 7,
    padding: 7,
    cursor: 'pointer',
    display: 'flex',
  },
  clearIconBtn: { background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', display: 'flex', padding: 4 },
  emptyState: {
    gridColumn: '1 / -1',
    background: '#ffffff',
    border: '1px dashed #cbd5e1',
    borderRadius: 14,
    padding: '48px 20px',
    textAlign: 'center',
  },
  tableCard: {
    background: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: 14,
    overflow: 'hidden',
  },
  table: { width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 14 },
  trHead: { background: '#f8fafc', borderBottom: '1px solid #e2e8f0' },
  th: { padding: '12px 18px', fontSize: 12, fontWeight: 600, color: '#64748b' },
  trBody: { borderBottom: '1px solid #f1f5f9' },
  td: { padding: '14px 18px', color: '#475569' },
  roleSelect: {
    padding: '6px 10px',
    borderRadius: 8,
    border: '1px solid #cbd5e1',
    fontSize: 12.5,
    fontWeight: 600,
    background: '#ffffff',
  },
  modalBackdrop: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(15, 23, 42, 0.5)',
    backdropFilter: 'blur(4px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    zIndex: 50,
  },
  modalPanel: {
    background: '#ffffff',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 480,
    boxShadow: '0 20px 25px -5px rgba(15, 23, 42, 0.15)',
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
    paddingBottom: 12,
    borderBottom: '1px solid #f1f5f9',
  },
  modalInput: {
    width: '100%',
    padding: '10px 12px',
    borderRadius: 9,
    border: '1px solid #cbd5e1',
    fontSize: 14,
    color: '#0f172a',
    background: '#ffffff',
    outline: 'none',
  },
  modalFooter: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 8,
    paddingTop: 14,
    borderTop: '1px solid #f1f5f9',
  },
};