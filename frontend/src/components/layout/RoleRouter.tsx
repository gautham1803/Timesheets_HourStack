import React from 'react';
import { useAuth } from '@/providers/auth';

interface Props {
  employeeComponent: React.ReactNode;
  managerComponent: React.ReactNode;
}

export function RoleRouter({ employeeComponent, managerComponent }: Props) {
  const { role } = useAuth();
  return <>{role === 'manager' ? managerComponent : employeeComponent}</>;
}
