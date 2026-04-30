"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Stethoscope, Search, Filter, Eye, CheckCircle2, XCircle, Clock, 
  AlertTriangle, Loader2, FileText, Award, Calendar, MapPin,
  Phone, Mail, GraduationCap, Building, Star, Download
} from "lucide-react";
import api from "@/lib/api";

// ─── Types ────────────────────────────────────────────────────────────────────
interface Doctor {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  category: string;
  experience: number;
  verificationStatus: 'pending' | 'under_review' | 'approved' | 'rejected' | 'needs_correction';
  isVerified: boolean;
  createdAt: string;
  identityVerification?: {
    identityStatus: string;
    identityNotes?: string;
  };
  credentialVerification?: {
    credentialStatus: string;
    credentialNotes?: string;
  };
  platformApproval?: {
    adminReviewed: boolean;
    approvedBy?: string;
    approvalNotes?: string;
  };
  slaBreachLevel?: 'none' | 'amber' | 'red';
  daysInQueue?: number;
  registrationExpiryAlert?: boolean;
}

interface DoctorVerificationProps {
  className?: string;
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function DoctorVerification({ className = "" }: DoctorVerificationProps) {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [showDoctorModal, setShowDoctorModal] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    pages: 0,
  });

  useEffect(() => {
    loadDoctors();
  }, [pagination.page, filterStatus, searchTerm]);

  const loadDoctors = async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        status: filterStatus === 'all' ? '' : filterStatus,
      });

      const response = await api.get(`/admin/doctors/verification-queue?${params}`);
      if (response.data.success) {
        setDoctors(response.data.data.doctors);
        setPagination(prev => ({
          ...prev,
          total: response.data.data.total,
          pages: response.data.data.totalPages,
        }));
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load doctors');
    } finally {
      setLoading(false);
    }
  };

  const handleDoctorAction = async (doctorId: string, action: string, data?: any) => {
    setActionLoading(doctorId + action);
    try {
      let endpoint = '';
      switch (action) {
        case 'approve-layer1':
          endpoint = `/admin/doctors/${doctorId}/approve-layer1`;
          break;
        case 'approve-layer2':
          endpoint = `/admin/doctors/${doctorId}/approve-layer2`;
          break;
        case 'approve':
          endpoint = `/admin/doctors/${doctorId}/approve`;
          break;
        case 'reject':
          endpoint = `/admin/doctors/${doctorId}/reject`;
          break;
        case 'request-correction':
          endpoint = `/admin/doctors/${doctorId}/request-correction`;
          break;
        default:
          throw new Error('Invalid action');
      }

      const response = await api.post(endpoint, data);
      if (response.data.success) {
        await loadDoctors(); // Refresh the list
        setShowDoctorModal(false);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || `Failed to ${action} doctor`);
    } finally {
      setActionLoading(null);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return 'bg-green-100 text-green-700';
      case 'rejected':
        return 'bg-red-100 text-red-700';
      case 'under_review':
        return 'bg-blue-100 text-blue-700';
      case 'needs_correction':
        return 'bg-orange-100 text-orange-700';
      default:
        return 'bg-yellow-100 text-yellow-700';
    }
  };

  const getSLAColor = (level: string) => {
    switch (level) {
      case 'red':
        return 'bg-red-500';
      case 'amber':
        return 'bg-amber-500';
      default:
        return 'bg-green-500';
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const filteredDoctors = doctors.filter(doctor => {
    const matchesSearch = !searchTerm || 
      doctor.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doctor.email.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = filterStatus === 'all' || doctor.verificationStatus === filterStatus;

    return matchesSearch && matchesStatus;
  });

  return (
    <div className={`bg-white rounded-xl border border-slate-200 ${className}`}>
      {/* Header */}
      <div className="p-6 border-b border-slate-200">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-teal-100 rounded-lg flex items-center justify-center">
              <Stethoscope className="w-5 h-5 text-teal-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">Doctor Verification</h2>
              <p className="text-sm text-slate-600">
                {pagination.total} doctors in verification queue
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              onClick={loadDoctors}
              variant="outline"
              size="sm"
              disabled={loading}
            >
              <Clock className={`w-4 h-4 mr-1 ${loading ? 'animate-spin' : ''}`} />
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
                placeholder="Search doctors..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="under_review">Under Review</option>
            <option value="needs_correction">Needs Correction</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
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

      {/* Doctors Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="text-left p-4 font-medium text-slate-700">Doctor</th>
              <th className="text-left p-4 font-medium text-slate-700">Category</th>
              <th className="text-left p-4 font-medium text-slate-700">Status</th>
              <th className="text-left p-4 font-medium text-slate-700">SLA</th>
              <th className="text-left p-4 font-medium text-slate-700">Applied</th>
              <th className="text-left p-4 font-medium text-slate-700">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="p-8 text-center">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
                  <p className="text-slate-600">Loading doctors...</p>
                </td>
              </tr>
            ) : filteredDoctors.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center">
                  <Stethoscope className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                  <p className="text-slate-600">No doctors found</p>
                </td>
              </tr>
            ) : (
              filteredDoctors.map((doctor) => (
                <tr key={doctor._id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gradient-to-br from-teal-400 to-blue-400 rounded-full flex items-center justify-center">
                        <span className="text-white font-semibold text-sm">
                          {doctor.name.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <div className="font-medium text-slate-900">{doctor.name}</div>
                        <div className="text-sm text-slate-600">{doctor.email}</div>
                      </div>
                    </div>
                  </td>
                  
                  <td className="p-4">
                    <div className="text-sm">
                      <div className="font-medium text-slate-900 capitalize">
                        {doctor.category}
                      </div>
                      <div className="text-slate-600">
                        {doctor.experience} years exp.
                      </div>
                    </div>
                  </td>
                  
                  <td className="p-4">
                    <span className={`px-2 py-1 text-xs rounded-full font-medium ${getStatusColor(doctor.verificationStatus)}`}>
                      {doctor.verificationStatus.replace('_', ' ')}
                    </span>
                  </td>
                  
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <div className={`w-3 h-3 rounded-full ${getSLAColor(doctor.slaBreachLevel || 'none')}`}></div>
                      <span className="text-sm text-slate-600">
                        {doctor.daysInQueue} days
                      </span>
                    </div>
                  </td>
                  
                  <td className="p-4">
                    <div className="text-sm text-slate-600">
                      {formatDate(doctor.createdAt)}
                    </div>
                  </td>
                  
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedDoctor(doctor);
                          setShowDoctorModal(true);
                        }}
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                      
                      {doctor.verificationStatus === 'pending' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDoctorAction(doctor._id, 'approve-layer1')}
                          disabled={actionLoading === doctor._id + 'approve-layer1'}
                          className="text-green-600 hover:text-green-700"
                        >
                          {actionLoading === doctor._id + 'approve-layer1' ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <CheckCircle2 className="w-4 h-4" />
                          )}
                        </Button>
                      )}
                      
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDoctorAction(doctor._id, 'reject', { reason: 'Rejected by admin' })}
                        disabled={actionLoading === doctor._id + 'reject'}
                        className="text-red-600 hover:text-red-700"
                      >
                        {actionLoading === doctor._id + 'reject' ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <XCircle className="w-4 h-4" />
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
            Showing {((pagination.page - 1) * pagination.limit) + 1} to {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} doctors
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

      {/* Doctor Details Modal */}
      {showDoctorModal && selectedDoctor && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-200">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-slate-900">Doctor Verification Details</h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowDoctorModal(false)}
                >
                  <XCircle className="w-4 h-4" />
                </Button>
              </div>
            </div>
            
            <div className="p-6 space-y-6">
              {/* Doctor Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-slate-700">Name</label>
                  <p className="text-slate-900">{selectedDoctor.name}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700">Category</label>
                  <p className="text-slate-900 capitalize">{selectedDoctor.category}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700">Email</label>
                  <p className="text-slate-900">{selectedDoctor.email}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700">Phone</label>
                  <p className="text-slate-900">{selectedDoctor.phone || 'Not provided'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700">Experience</label>
                  <p className="text-slate-900">{selectedDoctor.experience} years</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700">Applied</label>
                  <p className="text-slate-900">{formatDate(selectedDoctor.createdAt)}</p>
                </div>
              </div>

              {/* Verification Status */}
              <div className="border-t border-slate-200 pt-6">
                <h4 className="text-lg font-semibold text-slate-900 mb-4">Verification Progress</h4>
                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center">
                    <div className={`w-12 h-12 rounded-full mx-auto mb-2 flex items-center justify-center ${
                      selectedDoctor.identityVerification?.identityStatus === 'verified' 
                        ? 'bg-green-100 text-green-600' 
                        : 'bg-slate-100 text-slate-400'
                    }`}>
                      <FileText className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-medium">Identity</p>
                    <p className="text-xs text-slate-600">
                      {selectedDoctor.identityVerification?.identityStatus || 'pending'}
                    </p>
                  </div>
                  
                  <div className="text-center">
                    <div className={`w-12 h-12 rounded-full mx-auto mb-2 flex items-center justify-center ${
                      selectedDoctor.credentialVerification?.credentialStatus === 'verified' 
                        ? 'bg-green-100 text-green-600' 
                        : 'bg-slate-100 text-slate-400'
                    }`}>
                      <GraduationCap className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-medium">Credentials</p>
                    <p className="text-xs text-slate-600">
                      {selectedDoctor.credentialVerification?.credentialStatus || 'pending'}
                    </p>
                  </div>
                  
                  <div className="text-center">
                    <div className={`w-12 h-12 rounded-full mx-auto mb-2 flex items-center justify-center ${
                      selectedDoctor.platformApproval?.adminReviewed 
                        ? 'bg-green-100 text-green-600' 
                        : 'bg-slate-100 text-slate-400'
                    }`}>
                      <Award className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-medium">Platform</p>
                    <p className="text-xs text-slate-600">
                      {selectedDoctor.platformApproval?.adminReviewed ? 'reviewed' : 'pending'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-4 border-t border-slate-200">
                <Button
                  onClick={() => handleDoctorAction(selectedDoctor._id, 'approve-layer1', { notes: 'Identity approved' })}
                  disabled={actionLoading === selectedDoctor._id + 'approve-layer1'}
                  className="bg-green-600 hover:bg-green-700"
                >
                  {actionLoading === selectedDoctor._id + 'approve-layer1' ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                  )}
                  Approve Layer 1
                </Button>
                
                <Button
                  onClick={() => handleDoctorAction(selectedDoctor._id, 'approve-layer2', { notes: 'Credentials approved' })}
                  disabled={actionLoading === selectedDoctor._id + 'approve-layer2'}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  {actionLoading === selectedDoctor._id + 'approve-layer2' ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                  )}
                  Approve Layer 2
                </Button>
                
                <Button
                  onClick={() => handleDoctorAction(selectedDoctor._id, 'approve', { notes: 'Doctor fully approved' })}
                  disabled={actionLoading === selectedDoctor._id + 'approve'}
                  className="bg-teal-600 hover:bg-teal-700"
                >
                  {actionLoading === selectedDoctor._id + 'approve' ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Award className="w-4 h-4 mr-2" />
                  )}
                  Final Approval
                </Button>
                
                <Button
                  onClick={() => handleDoctorAction(selectedDoctor._id, 'reject', { reason: 'Application rejected' })}
                  disabled={actionLoading === selectedDoctor._id + 'reject'}
                  variant="outline"
                  className="text-red-600 border-red-200 hover:bg-red-50"
                >
                  {actionLoading === selectedDoctor._id + 'reject' ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <XCircle className="w-4 h-4 mr-2" />
                  )}
                  Reject
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}