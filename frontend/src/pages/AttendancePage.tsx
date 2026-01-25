import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuthStore } from '../store/authStore';
import { startOfMonth, endOfMonth, eachDayOfInterval, format, isToday, getDay } from 'date-fns';

interface AttendanceRecord {
  id: string;
  date: string;
  checkIn: string | null;
  checkOut: string | null;
  status: string;
  workHours: number | null;
  overtimeHours: number | null;
  employee: {
    id: string;
    firstName: string;
    lastName: string;
    employeeCode: string;
  };
}

// Calendar View Component
interface AttendanceCalendarViewProps {
  records: AttendanceRecord[];
  currentMonth: Date;
  onMonthChange: (date: Date) => void;
}

const AttendanceCalendarView = ({ records, currentMonth, onMonthChange }: AttendanceCalendarViewProps) => {
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
  
  // Get first day of month to calculate offset
  const firstDayOfWeek = getDay(monthStart);
  const daysOffset = firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1; // Monday = 0
  
  // Create a map of date strings to records for quick lookup
  const recordsByDate = new Map<string, AttendanceRecord[]>();
  records.forEach(record => {
    const dateStr = format(new Date(record.date), 'yyyy-MM-dd');
    if (!recordsByDate.has(dateStr)) {
      recordsByDate.set(dateStr, []);
    }
    recordsByDate.get(dateStr)!.push(record);
  });

  const navigateMonth = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentMonth);
    if (direction === 'prev') {
      newDate.setMonth(newDate.getMonth() - 1);
    } else {
      newDate.setMonth(newDate.getMonth() + 1);
    }
    onMonthChange(newDate);
  };

  const goToToday = () => {
    onMonthChange(new Date());
  };

  return (
    <div className="p-6">
      {/* Calendar Header */}
      <div className="flex justify-between items-center mb-6">
        <button
          onClick={() => navigateMonth('prev')}
          className="px-4 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition"
        >
          ← Previous
        </button>
        <div className="flex items-center space-x-4">
          <h3 className="text-xl font-semibold text-gray-900">
            {format(currentMonth, 'MMMM yyyy')}
          </h3>
          <button
            onClick={goToToday}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm"
          >
            Today
          </button>
        </div>
        <button
          onClick={() => navigateMonth('next')}
          className="px-4 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition"
        >
          Next →
        </button>
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 gap-2">
        {/* Day Headers */}
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
          <div key={day} className="text-center text-sm font-semibold text-gray-700 py-2">
            {day}
          </div>
        ))}

        {/* Empty cells for days before month start */}
        {Array.from({ length: daysOffset }).map((_, idx) => (
          <div key={`empty-${idx}`} className="h-24 bg-gray-50 rounded-lg"></div>
        ))}

        {/* Calendar Days */}
        {daysInMonth.map((day) => {
          const dateStr = format(day, 'yyyy-MM-dd');
          const dayRecords = recordsByDate.get(dateStr) || [];
          const isCurrentDay = isToday(day);

          return (
            <div
              key={dateStr}
              className={`min-h-24 border rounded-lg p-2 ${
                isCurrentDay
                  ? 'bg-blue-50 border-blue-300'
                  : 'bg-white border-gray-200'
              }`}
            >
              <div className={`text-sm font-medium mb-1 ${isCurrentDay ? 'text-blue-700' : 'text-gray-900'}`}>
                {format(day, 'd')}
              </div>
              <div className="space-y-1">
                {dayRecords.map((record) => (
                  <div
                    key={record.id}
                    className="text-xs bg-white rounded p-1 border border-gray-200"
                  >
                    <div className="font-semibold text-gray-900">
                      {record.employee.firstName} {record.employee.lastName}
                    </div>
                    {record.checkIn && (
                      <div className="text-green-600">
                        In: {new Date(record.checkIn).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    )}
                    {record.checkOut && (
                      <div className="text-red-600">
                        Out: {new Date(record.checkOut).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    )}
                    {record.workHours && (
                      <div className="text-gray-600">
                        {Number(record.workHours).toFixed(1)}h
                      </div>
                    )}
                    <div className={`text-xs mt-1 ${
                      record.status === 'PRESENT'
                        ? 'text-green-700'
                        : record.status === 'ABSENT'
                        ? 'text-red-700'
                        : 'text-yellow-700'
                    }`}>
                      {record.status}
                    </div>
                  </div>
                ))}
                {dayRecords.length === 0 && (
                  <div className="text-xs text-gray-400">No records</div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-6 flex items-center justify-center space-x-6 text-sm">
        <div className="flex items-center space-x-2">
          <div className="w-4 h-4 bg-blue-50 border border-blue-300 rounded"></div>
          <span className="text-gray-600">Today</span>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-4 h-4 bg-green-100 rounded"></div>
          <span className="text-gray-600">Present</span>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-4 h-4 bg-red-100 rounded"></div>
          <span className="text-gray-600">Absent</span>
        </div>
      </div>
    </div>
  );
};

const AttendancePage = () => {
  const { user, loadUser } = useAuthStore();
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [myRecords, setMyRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMyRecords, setLoadingMyRecords] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkedIn, setCheckedIn] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);
  const [loadingUser, setLoadingUser] = useState(false);
  const [componentError, setComponentError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'team' | 'my'>('team'); // For managers to toggle view
  const [displayMode, setDisplayMode] = useState<'table' | 'calendar'>('table'); // Table or Calendar view
  const [currentMonth, setCurrentMonth] = useState(new Date()); // Current month for calendar
  
  // Check if user is a manager
  const isManager = user?.role === 'MANAGER';
  const isHRManager = user?.role === 'HR_MANAGER';
  const isOrgAdmin = user?.role === 'ORG_ADMIN';
  const canViewTeamAttendance = isManager || isHRManager || isOrgAdmin;

  // Load user data if not available
  useEffect(() => {
    if (!user && !loadingUser) {
      setLoadingUser(true);
      loadUser()
        .catch((err) => {
          console.error('Failed to load user:', err);
          setComponentError('Failed to load user data. Please refresh the page.');
        })
        .finally(() => {
          setLoadingUser(false);
        });
    }
  }, [user, loadUser, loadingUser]);

  useEffect(() => {
    if (user) {
      try {
        fetchRecords();
        fetchMyRecords(); // Always fetch manager's own records
        checkTodayStatus();
      } catch (err: any) {
        console.error('Error in useEffect:', err);
        setComponentError(err.message || 'Failed to initialize attendance page');
      }
    }
  }, [user]);

  const fetchRecords = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get('/attendance/records', {
        params: {
          page: 1,
          limit: 50,
        },
      });
      if (response.data?.data?.records) {
        setRecords(response.data.data.records);
      } else {
        setRecords([]);
      }
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || err.message || 'Failed to fetch attendance records';
      setError(errorMsg);
      console.error('Error fetching records:', err);
      // Don't crash the component, just show error
      setRecords([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch manager's own attendance records
  const fetchMyRecords = async () => {
    if (!canViewTeamAttendance || !user?.employee?.id) return;
    
    try {
      setLoadingMyRecords(true);
      const response = await api.get('/attendance/records', {
        params: {
          page: 1,
          limit: 50,
          employeeId: user.employee.id, // Fetch own records specifically
        },
      });
      if (response.data?.data?.records) {
        setMyRecords(response.data.data.records);
      } else {
        setMyRecords([]);
      }
    } catch (err: any) {
      console.error('Error fetching my records:', err);
      setMyRecords([]);
    } finally {
      setLoadingMyRecords(false);
    }
  };

  const checkTodayStatus = async () => {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayStr = today.toISOString().split('T')[0];
      
      // For managers, check their own records, not team records
      const params: any = {
        page: 1,
        limit: 50,
        startDate: todayStr,
        endDate: todayStr,
      };
      
      // If manager, fetch own records for status check
      if (canViewTeamAttendance && user?.employee?.id) {
        params.employeeId = user.employee.id;
      }
      
      const response = await api.get('/attendance/records', { params });
      
      if (response.data?.data?.records) {
        const todayRecord = response.data.data.records.find(
          (r: AttendanceRecord) => {
            try {
              const recordDate = new Date(r.date).toISOString().split('T')[0];
              return recordDate === todayStr;
            } catch (e) {
              return false;
            }
          }
        );
        
        if (todayRecord?.checkIn && !todayRecord?.checkOut) {
          setCheckedIn(true);
        } else {
          setCheckedIn(false);
        }
      } else {
        setCheckedIn(false);
      }
    } catch (err) {
      // Ignore errors for status check - don't crash the component
      console.error('Error checking today status:', err);
      setCheckedIn(false);
    }
  };

  const handleCheckIn = async () => {
    try {
      setCheckingIn(true);
      setError(null);
      await api.post('/attendance/check-in', {
        notes: 'Checked in from web',
      });
      setCheckedIn(true);
      await Promise.all([fetchRecords(), fetchMyRecords(), checkTodayStatus()]);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to check in');
    } finally {
      setCheckingIn(false);
    }
  };

  const handleCheckOut = async () => {
    try {
      setCheckingOut(true);
      setError(null);
      const response = await api.post('/attendance/check-out', {
        notes: 'Checked out from web',
      });
      
      if (response.data.status === 'success') {
        setCheckedIn(false);
        // Refresh records and status
        await Promise.all([fetchRecords(), checkTodayStatus()]);
      }
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Failed to check out';
      setError(errorMessage);
      console.error('Check-out error:', err);
    } finally {
      setCheckingOut(false);
    }
  };

  // Show loading state while user is being loaded
  if (loadingUser || !user) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Show error state if component error occurred
  if (componentError) {
    return (
      <div className="min-h-screen bg-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-red-50 border border-red-200 rounded-lg p-6">
            <h2 className="text-lg font-semibold text-red-800 mb-2">Error Loading Attendance Page</h2>
            <p className="text-red-700 mb-4">{componentError}</p>
            <button
              onClick={() => {
                setComponentError(null);
                window.location.reload();
              }}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
            >
              Reload Page
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-4">
            <Link
              to="/dashboard"
              className="text-blue-600 hover:text-blue-700 font-medium"
            >
              ← Back to Dashboard
            </Link>
            <h1 className="text-2xl font-bold text-gray-900">Attendance Management</h1>
          </div>
          <Link
            to="/leave"
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            Leave Management
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-800 text-sm">{error}</p>
          </div>
        )}

        {/* Check-in/Check-out Section */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Today's Attendance</h2>
          <div className="flex space-x-4">
            {!checkedIn ? (
              <button
                onClick={handleCheckIn}
                disabled={checkingIn}
                className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {checkingIn ? 'Checking In...' : 'Check In'}
              </button>
            ) : (
              <button
                onClick={handleCheckOut}
                disabled={checkingOut}
                className="px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {checkingOut ? 'Checking Out...' : 'Check Out'}
              </button>
            )}
            <div className="flex items-center text-gray-600">
              <span className="text-sm">
                Status: {checkedIn ? '✅ Checked In' : '⏰ Not Checked In'}
              </span>
            </div>
          </div>
        </div>

        {/* Attendance Records */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold text-gray-900">
                {canViewTeamAttendance 
                  ? (viewMode === 'team' 
                      ? (isManager ? 'Team Attendance' : 'All Employees Attendance')
                      : 'My Attendance Records')
                  : 'My Attendance Records'}
              </h2>
              <div className="flex items-center space-x-4">
                {/* View Toggle: Table or Calendar */}
                <div className="flex bg-gray-100 rounded-lg p-1">
                  <button
                    onClick={() => setDisplayMode('table')}
                    className={`px-4 py-2 rounded-md text-sm font-medium transition ${
                      displayMode === 'table'
                        ? 'bg-white text-blue-600 shadow-sm'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    📋 Table
                  </button>
                  <button
                    onClick={() => setDisplayMode('calendar')}
                    className={`px-4 py-2 rounded-md text-sm font-medium transition ${
                      displayMode === 'calendar'
                        ? 'bg-white text-blue-600 shadow-sm'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    📅 Calendar
                  </button>
                </div>
                {canViewTeamAttendance && (
                  <>
                    <div className="flex bg-gray-100 rounded-lg p-1">
                      <button
                        onClick={() => setViewMode('team')}
                        className={`px-4 py-2 rounded-md text-sm font-medium transition ${
                          viewMode === 'team'
                            ? 'bg-white text-blue-600 shadow-sm'
                            : 'text-gray-600 hover:text-gray-900'
                        }`}
                      >
                        {isManager ? '👥 Team' : '👥 All Employees'}
                      </button>
                      <button
                        onClick={() => setViewMode('my')}
                        className={`px-4 py-2 rounded-md text-sm font-medium transition ${
                          viewMode === 'my'
                            ? 'bg-white text-blue-600 shadow-sm'
                            : 'text-gray-600 hover:text-gray-900'
                        }`}
                      >
                        👤 My Records
                      </button>
                    </div>
                    {viewMode === 'team' && (
                      <span className="text-sm text-gray-600 bg-blue-50 px-3 py-1 rounded-full">
                        {isManager ? '📊 Viewing your team members' : '📊 All employees'}
                      </span>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
          {loading || (viewMode === 'my' && loadingMyRecords) ? (
            <div className="p-8 text-center text-gray-500">Loading...</div>
          ) : (viewMode === 'my' ? myRecords : records).length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              {viewMode === 'my' 
                ? 'No attendance records found for you' 
                : 'No attendance records found'}
            </div>
          ) : displayMode === 'calendar' ? (
            <AttendanceCalendarView 
              records={viewMode === 'my' ? myRecords : records}
              currentMonth={currentMonth}
              onMonthChange={setCurrentMonth}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Employee
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Check In
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Check Out
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Work Hours
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Overtime
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {(viewMode === 'my' ? myRecords : records).map((record) => (
                    <tr key={record.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {new Date(record.date).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {record.employee.firstName} {record.employee.lastName}
                        <br />
                        <span className="text-gray-500 text-xs">{record.employee.employeeCode}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {record.checkIn
                          ? new Date(record.checkIn).toLocaleTimeString()
                          : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {record.checkOut
                          ? new Date(record.checkOut).toLocaleTimeString()
                          : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                            record.status === 'PRESENT'
                              ? 'bg-green-100 text-green-800'
                              : record.status === 'ABSENT'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-yellow-100 text-yellow-800'
                          }`}
                        >
                          {record.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {record.workHours ? `${Number(record.workHours).toFixed(2)} hrs` : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {record.overtimeHours ? `${Number(record.overtimeHours).toFixed(2)} hrs` : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default AttendancePage;
