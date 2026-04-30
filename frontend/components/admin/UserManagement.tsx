"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Users, Search, Filter, MoreHorizontal, Eye, Ban, CheckCircle2, 
  XCircle, Mail, Phone, Calendar, Shield, AlertTriangle, Loader2,
  Download, RefreshCw, UserX, UserCheck, Key, MessageSquare
} from "lucide-react";
import api from "@/lib/api";

// ─── Types ────────────────────────────────────────────────────────────────────
interface User {
  _id: string;
  displayName: string;
  email?: string;
  phone?: string;
  role: string;
  subscriptionPlan: string;
  subscriptionStatus: string;
  isActive: boolean;
  isVerified: boolean;
  isSuspended?: boolean;
  lastLoginAt?: string;
  createdAt: string;
  riskLevel?: 'low' | 'medium' | 'high';
  totalSessions?: number;
  totalSpent?: number;
}

interface UserManagementProps {
  className?: string;
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function UserManagement({ className = "" }: UserManagementProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRole, setFilterRole] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [showUserModal, setShowUserModal] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    pages: 0,
  });

  useEffect(() => {
    loadUsers();
  }, [pagination.page, filterRole, filterStatus, searchTerm]);

  const loadUsers = async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
        search: searchTerm,
        role: filterRole === 'all' ? '' : filterRole,
        status: filterStatus === 'all' ? '' : filterStatus,
      });

      const response = await api.get(`/admin/users?${params}`);
      if (response.data.success) {
        setUsers(response.data.data.users);
        setPagination(prev => ({
          ...prev,
          total: response.data.data.total,
          pages: response.data.data.pages,
        }));
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const handleUserAction = async (userId: string, action: string) => {
    setActionLoading(userId + action);
    try {
      let endpoint = '';
      switch (action) {
        case 'suspend':
          endpoint = `/admin/users/${userId}/suspend`;
          break;
        case 'unsuspend':
          endpoint = `/admin/users/${userId}/unsuspend`;
          break;
        case 'verify':
          endpoint = `/admin/users/${userId}/verify-email`;
          break;
        case 'reset-password':
          endpoint = `/admin/users/${userId}/reset-password`;
          break;
        default:
          throw new Error('Invalid action');
      }

      const response = await api.post(endpoint);
      if (response.data.success) {
        await loadUsers(); // Refresh the list
      }
    } catch (err: any) {
      setError(err.response?.data?.message || `Failed to ${action} user`);
    } finally {
      setActionLoading(null);
    }
  };

  const exportUsers = async () => {
    try {
      const response = await api.get('/admin/users/export', {
        responseType: 'blob',
      });
      
      const blob = new Blob([response.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `users-export-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to export users');
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'admin':
      case 'super_admin':
        return 'bg-red-100 text-red-700';
      case 'doctor':
        return 'bg-teal-100 text-teal-700';
      default:
        return 'bg-blue-100 text-blue-700';
    }
  };

  const getStatusColor = (user: User) => {
    if (user.isSuspended) return 'bg-red-100 text-red-700';
    if (!user.isActive) return 'bg-gray-100 text-gray-700';
    if (!user.isVerified) return 'bg-yellow-100 text-yellow-700';
    return 'bg-green-100 text-green-700';
  };

  const getStatusText = (user: User) => {
    if (user.isSuspended) return 'Suspended';
    if (!user.isActive) return 'Inactive';
    if (!user.isVerified) return 'Unverified';
    return 'Active';
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const filteredUsers = users.filter(user => {
    const matchesSearch = !searchTerm || 
      user.displayName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.phone?.includes(searchTerm);
    
    const matchesRole = filterRole === 'all' || user.role === filterRole;
    const matchesStatus = filterStatus === 'all' || 
      (filterStatus === 'active' && user.isActive && !user.isSuspended) ||
      (filterStatus === 'suspended' && user.isSuspended) ||
      (filterStatus === 'unverified' && !user.isVerified);

    return matchesSearch && matchesRole && matchesStatus;
  });

  return (
    <div className={`bg-white rounded-xl border border-slate-200 ${className}`}>
      {/* Header */}
      <div className="p-6 border-b border-slate-200">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <Users className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">User Management</h2>
              <p className="text-sm text-slate-600">
                {pagination.total} total users
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              onClick={exportUsers}
              variant="outline"
              size="sm"
            >
              <Download className="w-4 h-4 mr-1" />
              Export
            </Button>
            <Button
              onClick={loadUsers}
              variant="outline"
              size="sm"
              disabled={loading}
            >
              <RefreshCw className={`w-4 h-4 mr-1 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Search users..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          
          <select
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Roles</option>
            <option value="user">Users</option>
            <option value="doctor">Doctors</option>
            <option value="admin">Admins</option>
          </select>
          
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="unverified">Unverified</option>
          </select>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="p-4 bg-red-50 border-b border-red-200">
          <div className="flex items-center gap-2 text-red-700">
            <AlertTriangle className="w-4 h-4" />
            <span className="text-sm">{error}</span>
          </div>
        </div>
      )}

      {/* Users Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="text-left p-4 font-medium text-slate-700">User</th>
              <th className="text-left p-4 font-medium text-slate-700">Role</th>
              <th className="text-left p-4 font-medium text-slate-700">Status</th>
              <th className="text-left p-4 font-medium text-slate-700">Subscription</th>
              <th className="text-left p-4 font-medium text-slate-700">Last Login</th>
              <th className="text-left p-4 font-medium text-slate-700">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="p-8 text-center">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
                  <p className="text-slate-600">Loading users...</p>
                </td>
              </tr>
            ) : filteredUsers.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center">
                  <Users className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                  <p className="text-slate-600">No users found</p>
                </td>
              </tr>
            ) : (
              filteredUsers.map((user) => (
                <tr key={user._id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gradient-to-br from-purple-400 to-pink-400 rounded-full flex items-center justify-center">
                        <span className="text-white font-semibold text-sm">
                          {user.displayName.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <div className="font-medium text-slate-900">{user.displayName}</div>
                        <div className="text-sm text-slate-600">
                          {user.email || user.phone || 'No contact info'}
                        </div>
                      </div>
                    </div>
                  </td>
                  
                  <td className="p-4">
                    <span className={`px-2 py-1 text-xs rounded-full font-medium ${getRoleColor(user.role)}`}>
                      {user.role}
                    </span>
                  </td>
                  
                  <td className="p-4">
                    <span className={`px-2 py-1 text-xs rounded-full font-medium ${getStatusColor(user)}`}>
                      {getStatusText(user)}
                    </span>
                  </td>
                  
                  <td className="p-4">
                    <div className="text-sm">
                      <div className="font-medium text-slate-900 capitalize">
                        {user.subscriptionPlan || 'Free'}
                      </div>
                      <div className="text-slate-600 capitalize">
                        {user.subscriptionStatus || 'N/A'}
                      </div>
                    </div>
                  </td>
                  
                  <td className="p-4">
                    <div className="text-sm text-slate-600">
                      {user.lastLoginAt ? formatDate(user.lastLoginAt) : 'Never'}
                    </div>
                  </td>
                  
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedUser(user);
                          setShowUserModal(true);
                        }}
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                      
                      {user.isSuspended ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleUserAction(user._id, 'unsuspend')}
                          disabled={actionLoading === user._id + 'unsuspend'}
                          className="text-green-600 hover:text-green-700"
                        >
                          {actionLoading === user._id + 'unsuspend' ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <UserCheck className="w-4 h-4" />
                          )}
                        </Button>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleUserAction(user._id, 'suspend')}
                          disabled={actionLoading === user._id + 'suspend'}
                          className="text-red-600 hover:text-red-700"
                        >
                          {actionLoading === user._id + 'suspend' ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <UserX className="w-4 h-4" />
                          )}
                        </Button>
                      )}
                      
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleUserAction(user._id, 'reset-password')}
                        disabled={actionLoading === user._id + 'reset-password'}
                        className="text-blue-600 hover:text-blue-700"
                      >
                        {actionLoading === user._id + 'reset-password' ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Key className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="p-4 border-t border-slate-200 flex items-center justify-between">
          <div className="text-sm text-slate-600">
            Showing {((pagination.page - 1) * pagination.limit) + 1} to {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} users
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
              disabled={pagination.page === 1}
            >
              Previous
            </Button>
            
            <span className="text-sm text-slate-600">
              Page {pagination.page} of {pagination.pages}
            </span>
            
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
              disabled={pagination.page === pagination.pages}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* User Details Modal */}
      {showUserModal && selectedUser && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-200">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-slate-900">User Details</h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowUserModal(false)}
                >
                  <XCircle className="w-4 h-4" />
                </Button>
              </div>
            </div>
            
            <div className="p-6 space-y-6">
              {/* User Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-slate-700">Name</label>
                  <p className="text-slate-900">{selectedUser.displayName}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700">Role</label>
                  <p className="text-slate-900 capitalize">{selectedUser.role}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700">Email</label>
                  <p className="text-slate-900">{selectedUser.email || 'Not provided'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700">Phone</label>
                  <p className="text-slate-900">{selectedUser.phone || 'Not provided'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700">Subscription</label>
                  <p className="text-slate-900 capitalize">{selectedUser.subscriptionPlan || 'Free'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700">Status</label>
                  <p className="text-slate-900">{getStatusText(selectedUser)}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700">Joined</label>
                  <p className="text-slate-900">{formatDate(selectedUser.createdAt)}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700">Last Login</label>
                  <p className="text-slate-900">
                    {selectedUser.lastLoginAt ? formatDate(selectedUser.lastLoginAt) : 'Never'}
                  </p>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-4 border-t border-slate-200">
                <Button
                  onClick={() => handleUserAction(selectedUser._id, 'verify')}
                  disabled={actionLoading === selectedUser._id + 'verify'}
                  className="bg-green-600 hover:bg-green-700"
                >
                  {actionLoading === selectedUser._id + 'verify' ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                  )}
                  Verify Email
                </Button>
                
                <Button
                  onClick={() => handleUserAction(selectedUser._id, 'reset-password')}
                  disabled={actionLoading === selectedUser._id + 'reset-password'}
                  variant="outline"
                >
                  {actionLoading === selectedUser._id + 'reset-password' ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Key className="w-4 h-4 mr-2" />
                  )}
                  Reset Password
                </Button>
                
                {selectedUser.isSuspended ? (
                  <Button
                    onClick={() => handleUserAction(selectedUser._id, 'unsuspend')}
                    disabled={actionLoading === selectedUser._id + 'unsuspend'}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    {actionLoading === selectedUser._id + 'unsuspend' ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <UserCheck className="w-4 h-4 mr-2" />
                    )}
                    Unsuspend
                  </Button>
                ) : (
                  <Button
                    onClick={() => handleUserAction(selectedUser._id, 'suspend')}
                    disabled={actionLoading === selectedUser._id + 'suspend'}
                    variant="outline"
                    className="text-red-600 border-red-200 hover:bg-red-50"
                  >
                    {actionLoading === selectedUser._id + 'suspend' ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <UserX className="w-4 h-4 mr-2" />
                    )}
                    Suspend
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}