import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Briefcase,
  Calendar,
  Edit3,
  History,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Trash2,
  User,
} from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import { UserAvatar } from '@/components/users/UserAvatar'
import { UserStatusModal } from '@/components/users/UserStatusModal'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Modal,
  PageHeader,
} from '@/components/ui'
import { PERMISSIONS } from '@/config/permissions'
import { useAuth } from '@/hooks/useAuth'
import { changeUserStatus, deleteUser, getUserById } from '@/services/userService'
import { getUserStatusTone } from '@/utils/userValidation'

function formatTimestamp(ts) {
  if (!ts) return 'Never'
  return ts.slice(0, 16).replace('T', ' ')
}

export function UserDetailPage() {
  const { userId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { user: currentUser } = useAuth()
  const basePath = currentUser?.assignedRole?.homePath || '/admin'
  const actorName = currentUser?.name || currentUser?.fullName || 'Aarav Mehta'

  const [profile, setProfile] = useState(() => getUserById(userId))
  const [statusModalOpen, setStatusModalOpen] = useState(false)
  const [deleteModalOpen, setDeleteModalOpen] = useState(false)
  const [toast, setToast] = useState(() => location.state?.toast || null)

  const refresh = () => setProfile(getUserById(userId))

  if (!profile) {
    return (
      <div className="space-y-6">
        <PageHeader title="User Not Found" />
        <AlertBanner tone="error" message={`User "${userId}" could not be found.`} />
        <Link to={`${basePath}/users`}>
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4" />
            Back to User Directory
          </Button>
        </Link>
      </div>
    )
  }

  const isSelf = profile.id === currentUser?.id

  const handleStatusConfirm = (id, nextStatus, reason) => {
    const updated = changeUserStatus(id, nextStatus, reason, actorName, currentUser?.id)
    refresh()
    setStatusModalOpen(false)
    setToast({
      tone: 'success',
      message: `Account status changed to "${updated.statusLabel}".`,
    })
  }

  const handleDelete = () => {
    try {
      const res = deleteUser(profile.id, currentUser?.id)
      navigate(`${basePath}/users`, {
        state: {
          toast: {
            tone: 'success',
            message: `Deleted user "${res.deletedName}".`,
          },
        },
      })
    } catch (err) {
      setDeleteModalOpen(false)
      setToast({ tone: 'error', message: err.message })
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={profile.fullName}
        description={`${profile.id} • ${profile.employeeId} • ${profile.designation}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to={`${basePath}/users`}>
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Directory
              </Button>
            </Link>
            <PermissionGate requiredPermissions={[PERMISSIONS.USERS_MANAGE]}>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setStatusModalOpen(true)}
              >
                <ShieldCheck className="h-3.5 w-3.5 text-teal-600" />
                Change Status
              </Button>
              <Link to={`${basePath}/users/${profile.id}/edit`}>
                <Button size="sm">
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit User
                </Button>
              </Link>
              {!isSelf && (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => setDeleteModalOpen(true)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </Button>
              )}
            </PermissionGate>
          </div>
        }
      />

      {toast && (
        <AlertBanner
          tone={toast.tone}
          message={toast.message}
          onDismiss={() => setToast(null)}
        />
      )}

      {/* Top Profile Banner */}
      <Card>
        <CardContent className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <UserAvatar name={profile.fullName} src={profile.profileImage} size="xl" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-slate-950">{profile.fullName}</h2>
                <Badge tone={getUserStatusTone(profile.statusLabel)} dot>
                  {profile.statusLabel}
                </Badge>
                {profile.assignedRole ? (
                  <Badge tone={profile.assignedRole.badgeTone || 'info'}>
                    {profile.assignedRole.name}
                  </Badge>
                ) : (
                  <Badge tone="neutral">Unassigned Role</Badge>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {profile.designation} • {profile.department}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                  {profile.email}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-slate-400" />
                  {profile.phone}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 text-xs sm:min-w-[260px]">
            <div>
              <p className="text-slate-400">Account Created</p>
              <p className="mt-0.5 font-semibold text-slate-900">
                {profile.registrationDate || '—'}
              </p>
            </div>
            <div>
              <p className="text-slate-400">Last Login</p>
              <p className="mt-0.5 font-semibold text-slate-900">
                {formatTimestamp(profile.lastLoginAt)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Personal Information */}
        <Card>
          <CardHeader className="border-b border-slate-100">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-teal-600" />
              <CardTitle>Personal Information</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 p-5 text-xs">
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2.5">
              <span className="text-slate-500">Full Name</span>
              <span className="font-semibold text-slate-900">{profile.fullName}</span>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2.5">
              <span className="text-slate-500">Email Address</span>
              <span className="font-semibold text-slate-900">{profile.email}</span>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2.5">
              <span className="text-slate-500">Phone Number</span>
              <span className="font-semibold text-slate-900">{profile.phone}</span>
            </div>
            <div className="flex items-start justify-between gap-4 pt-0.5">
              <span className="inline-flex items-center gap-1 text-slate-500">
                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                Address
              </span>
              <span className="max-w-[280px] text-right font-medium text-slate-800">
                {profile.address || '—'}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Professional & Role Information */}
        <Card>
          <CardHeader className="border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-teal-600" />
              <CardTitle>Professional & Account Information</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 p-5 text-xs">
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2.5">
              <span className="text-slate-500">User ID / Employee ID</span>
              <span className="font-mono font-semibold text-slate-900">
                {profile.id} • {profile.employeeId}
              </span>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2.5">
              <span className="text-slate-500">Department</span>
              <span className="font-semibold text-slate-900">{profile.department}</span>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2.5">
              <span className="text-slate-500">Designation</span>
              <span className="font-semibold text-slate-900">{profile.designation}</span>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2.5">
              <span className="text-slate-500">Assigned Role</span>
              <span className="font-semibold text-slate-900">
                {profile.assignedRole?.name || 'Unassigned'}
              </span>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2.5">
              <span className="text-slate-500">Assigned Location</span>
              <span className="font-semibold text-slate-900">
                {profile.warehouse || 'All Warehouses'}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="inline-flex items-center gap-1 text-slate-500">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                Joining Date
              </span>
              <span className="font-semibold text-slate-900">{profile.joiningDate}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Activity Summary */}
      <Card>
        <CardHeader className="border-b border-slate-100">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-teal-600" />
            <CardTitle>Activity Summary</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="divide-y divide-slate-100 p-0">
          {(profile.activities || []).length === 0 ? (
            <p className="p-6 text-center text-xs text-slate-500">
              No recent activity recorded for this account.
            </p>
          ) : (
            profile.activities.map((act) => (
              <div key={act.id} className="flex flex-col gap-1 p-4 text-xs sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-semibold text-slate-900">{act.action}</p>
                  <p className="text-slate-600">{act.detail}</p>
                </div>
                <div className="text-[11px] text-slate-400 sm:text-right">
                  <p>{formatTimestamp(act.timestamp)}</p>
                  <p>By {act.actor}</p>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {statusModalOpen && (
        <UserStatusModal
          user={profile}
          onClose={() => setStatusModalOpen(false)}
          onConfirm={handleStatusConfirm}
        />
      )}

      <Modal
        open={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Delete User Account"
        description="Confirm permanent removal from the user directory."
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDelete}>
              Confirm Delete
            </Button>
          </>
        }
      >
        <p className="text-xs text-slate-600">
          Remove <span className="font-semibold text-slate-950">{profile.fullName}</span> (
          {profile.email}) permanently?
        </p>
      </Modal>
    </div>
  )
}
