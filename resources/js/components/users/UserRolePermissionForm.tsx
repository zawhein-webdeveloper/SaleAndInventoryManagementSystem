import { useState, useEffect, forwardRef, useImperativeHandle } from "react"
import { FormMultipleSelect } from "@/components/common"
import userService, { User } from "@/lib/userService"
import roleService from "@/lib/roleService"

interface UserRolePermissionFormProps {
  user: User
  onSuccess: () => void
  onCancel: () => void
}

export interface UserRolePermissionFormRef {
  submit: () => Promise<void>
  isSubmitting: boolean
}

export const UserRolePermissionForm = forwardRef<UserRolePermissionFormRef, UserRolePermissionFormProps>(
  ({ user, onSuccess, onCancel }, ref) => {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errors, setErrors] = useState<Record<string, string[]>>({})
  const [roles, setRoles] = useState<Array<{ value: number; label: string }>>(
    []
  )
  const [permissions, setPermissions] = useState<
    Array<{ value: number; label: string }>
  >([])
  const [selectedRoles, setSelectedRoles] = useState<(string | number)[]>([])
  const [selectedPermissions, setSelectedPermissions] = useState<
    (string | number)[]
  >([])
  const [userRoles, setUserRoles] = useState<number[]>([])
  const [userPermissions, setUserPermissions] = useState<number[]>([])

  useEffect(() => {
    const loadData = async () => {
      try {
        // Load all available roles
        const rolesResponse = await roleService.all()
        if (rolesResponse.success && rolesResponse.data) {
          setRoles(
            rolesResponse.data.map((role) => ({
              value: role.id,
              label: role.name,
            }))
          )
        }

        // Load all available permissions
        const permissionsResponse = await roleService.allPermissions()
        if (permissionsResponse.success && permissionsResponse.data) {
          setPermissions(
            permissionsResponse.data.map((perm) => ({
              value: perm.id,
              label: perm.name,
            }))
          )
        }

        // Load user's current roles
        const userRolesResponse = await userService.getUserRoles(user.id)
        if (userRolesResponse.success && userRolesResponse.data) {
          const roleIds = userRolesResponse.data.map((r) => r.id)
          setUserRoles(roleIds)
          setSelectedRoles(roleIds)
        }

        // Load user's current permissions
        const userPermsResponse = await userService.getUserPermissions(user.id)
        if (userPermsResponse.success && userPermsResponse.data) {
          const permIds = userPermsResponse.data.map((p) => p.id)
          setUserPermissions(permIds)
          setSelectedPermissions(permIds)
        }
      } catch (error) {
        console.error("Failed to load data:", error)
      }
    }

    loadData()
  }, [user.id])

  const handleSubmit = async () => {
    setIsSubmitting(true)
    setErrors({})

    try {
      // Update roles
      const roleIds = selectedRoles.map(Number)
      await userService.assignRoles(user.id, roleIds)

      // Update permissions
      const permissionIds = selectedPermissions.map(Number)
      await userService.assignPermissions(user.id, permissionIds)

      onSuccess()
    } catch (error: any) {
      console.error("Failed to update roles/permissions:", error)
      if (error.errors) {
        setErrors(error.errors)
      } else {
        setErrors({
          general: [error.message || "Failed to update roles and permissions"],
        })
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  useImperativeHandle(ref, () => ({
    submit: handleSubmit,
    isSubmitting,
  }), [selectedRoles, selectedPermissions, user.id, onSuccess, isSubmitting])

  return (
    <div className="space-y-6">
      {/* User Info */}
      <div className="rounded-md bg-muted p-4">
        <h3 className="font-semibold">{user.name}</h3>
        <p className="text-sm text-muted-foreground">{user.email}</p>
      </div>

      {/* General Error */}
      {errors.general && (
        <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {errors.general[0]}
        </div>
      )}

      {/* Roles Selection */}
      <div>
        <FormMultipleSelect
          label="Roles"
          options={roles}
          value={selectedRoles}
          onChange={setSelectedRoles}
          searchable
          placeholder="Select roles for this user"
          helper="Users inherit permissions from their roles"
        />
        {userRoles.length > 0 && (
          <p className="text-xs text-muted-foreground mt-1">
            Current roles: {userRoles.length}
          </p>
        )}
      </div>

      {/* Direct Permissions Selection */}
      <div>
        <FormMultipleSelect
          label="Direct Permissions"
          options={permissions}
          value={selectedPermissions}
          onChange={setSelectedPermissions}
          searchable
          placeholder="Select direct permissions (optional)"
          helper="These are permissions assigned directly to the user, in addition to role permissions"
        />
        {userPermissions.length > 0 && (
          <p className="text-xs text-muted-foreground mt-1">
            Current direct permissions: {userPermissions.length}
          </p>
        )}
      </div>

      {/* Info Note */}
      <div className="rounded-md bg-blue-50 dark:bg-blue-950 p-4 text-sm">
        <p className="font-medium mb-1">How permissions work:</p>
        <ul className="list-disc list-inside space-y-1 text-muted-foreground">
          <li>Users get permissions from their assigned roles</li>
          <li>Direct permissions are added on top of role permissions</li>
          <li>Users have all permissions from roles + direct permissions</li>
        </ul>
      </div>

    </div>
  )
})

UserRolePermissionForm.displayName = 'UserRolePermissionForm'

