export function isSuperAdminUser(user, adminProfile) {
  return Boolean(
    user &&
    adminProfile?.uid === user.uid &&
    adminProfile.isSuperAdmin
  );
}
