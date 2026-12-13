'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Layers,
  Plus,
  Search,
  Shield,
  Users,
} from 'lucide-react';
import { AdminForm } from '@/components/admin/admin-form';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { AdminService } from '@/services/admin.service';

type AdminData = Awaited<ReturnType<typeof AdminService.getDashboardData>>;
type AdminUser = AdminData['users'][number];
type AdminFamily = AdminData['families'][number];
type AdminStandard = AdminFamily['standards'][number];
type AdminSection = AdminStandard['sections'][number];
type AdminItem = AdminSection['items'][number];

const inputClass =
  'mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-200 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100';

const ROLE_META: Record<AdminUser['role'], { label: string; variant: 'default' | 'warning' | 'secondary' }> = {
  ADMIN: { label: 'Administrador', variant: 'default' },
  EVALUATOR: { label: 'Evaluador', variant: 'warning' },
  CONSULTANT: { label: 'Consultor (Solo lectura)', variant: 'secondary' },
};

const ACCESS_OPTIONS: Record<string, string> = {
  FREE: 'Acceso libre',
  ISO_PAID: 'Catálogo ISO (de pago)',
  INSTITUTIONAL: 'Copia institucional',
};

const CATEGORY_OPTIONS: Record<string, string> = {
  OVERVIEW: 'Visión general y vocabulario',
  FRAMEWORK: 'Marco y taxonomía',
  ASSESSMENT: 'Evaluación y certificación',
  SPECIFICATIONS: 'Especificaciones de perfiles',
  GUIDELINES: 'Guías de gestión e ingeniería',
};

function Field({
  name,
  label,
  value,
  type = 'text',
  multiline = false,
  optional = false,
  placeholder,
}: {
  name: string;
  label: string;
  value?: string | number;
  type?: string;
  multiline?: boolean;
  optional?: boolean;
  placeholder?: string;
}) {
  return (
    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300">
      {label}
      {multiline ? (
        <textarea
          className={inputClass}
          name={name}
          defaultValue={value}
          required={!optional}
          rows={3}
          maxLength={4000}
          placeholder={placeholder}
        />
      ) : (
        <input
          className={inputClass}
          name={name}
          type={type}
          defaultValue={value}
          required={!optional}
          min={type === 'number' ? 0 : undefined}
          max={type === 'number' ? 9999 : undefined}
          minLength={type === 'password' ? 10 : undefined}
          autoComplete={type === 'password' ? 'new-password' : undefined}
          placeholder={placeholder}
        />
      )}
    </label>
  );
}

function Select({
  name,
  label,
  value,
  options,
}: {
  name: string;
  label: string;
  value: string;
  options: Record<string, string>;
}) {
  return (
    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300">
      {label}
      <select name={name} className={inputClass} defaultValue={value} required>
        {Object.entries(options).map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

function UserFormFields({
  user,
  actorId,
  onSuccess,
}: {
  user?: AdminUser;
  actorId: string;
  onSuccess?: (action: 'save' | 'delete') => void;
}) {
  const isOwnAccount = user?.id === actorId;
  const hasEvaluations = (user?._count.evaluations ?? 0) > 0;
  const canDelete = Boolean(user) && !isOwnAccount && !hasEvaluations;

  return (
    <div className="space-y-2">
      <AdminForm
        entity="user"
        id={user?.id}
        removable={canDelete}
        onSuccess={onSuccess}
      >
        <Field name="name" label="Nombre completo" value={user?.name} placeholder="Ej. Ing. María López" />
        <Field name="email" label="Correo institucional" type="email" value={user?.email} placeholder="usuario@espe.edu.ec" />
        <Select
          name="role"
          label="Rol de acceso (RBAC)"
          value={user?.role ?? 'EVALUATOR'}
          options={{
            ADMIN: 'Administrador (Control total)',
            EVALUATOR: 'Evaluador (Califica checklists)',
            CONSULTANT: 'Consultor (Solo lectura)',
          }}
        />
        <Field
          name="password"
          label={user ? 'Nueva contraseña (opcional, mín. 10 caracteres)' : 'Contraseña (mínimo 10 caracteres)'}
          type="password"
          optional={Boolean(user)}
          placeholder="Mínimo 10 caracteres"
        />
      </AdminForm>
      {user && !canDelete && (
        <p className="text-xs text-gray-500">
          {isOwnAccount
            ? 'No puedes eliminar tu propia cuenta administradora activa.'
            : `Este usuario tiene ${user._count.evaluations} evaluación(es) vinculada(s) y no se puede eliminar para conservar el historial.`}
        </p>
      )}
    </div>
  );
}

function StandardFormFields({ standard, familyId }: { standard?: AdminStandard; familyId: string }) {
  return (
    <AdminForm
      entity="standard"
      id={standard?.id}
      parent={{ key: 'familyId', value: familyId }}
      removable={!standard?._count.evaluations}
    >
      <Field name="code" label="Código" value={standard?.code} placeholder="Ej. 29110-5-1-2" />
      <Field name="edition" label="Edición" value={standard?.edition} placeholder="Ej. 2025" />
      <Field name="title" label="Título completo" value={standard?.title} />
      <Field name="shortTitle" label="Título corto" value={standard?.shortTitle} />
      <Field name="targetAudience" label="Audiencia" value={standard?.targetAudience} />
      <Select name="category" label="Tipo de documento" value={standard?.category ?? 'GUIDELINES'} options={CATEGORY_OPTIONS} />
      <Field name="officialUrl" label="URL oficial (HTTPS)" type="url" value={standard?.officialUrl} placeholder="https://www.iso.org/standard/..." />
      <Select name="accessType" label="Tipo de acceso" value={standard?.accessType ?? 'ISO_PAID'} options={ACCESS_OPTIONS} />
      <Field name="purpose" label="Propósito" value={standard?.purpose} multiline />
      <Field name="introduction" label="Introducción (paráfrasis propia)" value={standard?.introduction} multiline />
    </AdminForm>
  );
}

function SectionFormFields({ standardId, section }: { standardId: string; section?: AdminSection }) {
  return (
    <AdminForm entity="section" id={section?.id} parent={{ key: 'standardId', value: standardId }}>
      <Field name="code" label="Código de apartado" value={section?.code} placeholder="Ej. GP.1" />
      <Field name="name" label="Nombre del apartado" value={section?.name} />
      <Field name="orderIndex" label="Orden" type="number" value={section?.orderIndex ?? 0} />
    </AdminForm>
  );
}

function ItemFormFields({ sectionId, item }: { sectionId: string; item?: AdminItem }) {
  return (
    <AdminForm entity="item" id={item?.id} parent={{ key: 'sectionId', value: sectionId }}>
      <Field name="code" label="Código de ítem" value={item?.code} placeholder="Ej. GP.1.1" />
      <Field name="orderIndex" label="Orden" type="number" value={item?.orderIndex ?? 0} />
      <Field name="statement" label="Práctica a verificar" value={item?.statement} multiline />
      <Field name="expectedDeliverable" label="Evidencia esperada" value={item?.expectedDeliverable} multiline />
      <Field name="targetRole" label="Rol sugerido" value={item?.targetRole} placeholder="GP, LT, PR, AN..." />
    </AdminForm>
  );
}

export function AdminWorkspace({
  users,
  families,
  actorId,
}: {
  users: AdminUser[];
  families: AdminFamily[];
  actorId: string;
}) {
  const [activeTab, setActiveTab] = useState<'users' | 'catalog'>('users');
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | AdminUser['role']>('ALL');
  const [showNewUser, setShowNewUser] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);

  const [selectedFamilyId, setSelectedFamilyId] = useState<string>(families[0]?.id ?? '');
  const [showNewFamily, setShowNewFamily] = useState(false);
  const [showEditFamily, setShowEditFamily] = useState(false);
  const [showNewStandard, setShowNewStandard] = useState(false);
  const [standardSearch, setStandardSearch] = useState('');
  const [expandedStandardId, setExpandedStandardId] = useState<string | null>(null);

  const totalStandards = useMemo(
    () => families.reduce((acc, family) => acc + family.standards.length, 0),
    [families]
  );

  const totalItems = useMemo(
    () =>
      families.reduce(
        (acc, family) =>
          acc +
          family.standards.reduce(
            (sAcc, std) =>
              sAcc + std.sections.reduce((secAcc, sec) => secAcc + sec.items.length, 0),
            0
          ),
        0
      ),
    [families]
  );

  const roleCounts = useMemo(() => {
    const counts = { ALL: users.length, ADMIN: 0, EVALUATOR: 0, CONSULTANT: 0 };
    for (const account of users) {
      counts[account.role] += 1;
    }
    return counts;
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((account) => {
      if (roleFilter !== 'ALL' && account.role !== roleFilter) return false;
      if (!q) return true;
      return (
        account.name.toLowerCase().includes(q) ||
        account.email.toLowerCase().includes(q) ||
        account.role.toLowerCase().includes(q)
      );
    });
  }, [users, userSearch, roleFilter]);

  const activeFamily = families.find((f) => f.id === selectedFamilyId) ?? families[0];

  const filteredStandards = useMemo(() => {
    if (!activeFamily) return [];
    const q = standardSearch.trim().toLowerCase();
    if (!q) return activeFamily.standards;
    return activeFamily.standards.filter(
      (std) =>
        std.code.toLowerCase().includes(q) ||
        std.shortTitle.toLowerCase().includes(q) ||
        std.title.toLowerCase().includes(q)
    );
  }, [activeFamily, standardSearch]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="space-y-1">
        <p className="flex items-center gap-2 text-sm font-semibold text-brand-800 dark:text-brand-200">
          <Shield className="h-4 w-4" aria-hidden="true" /> M7 · Panel de Administración
        </p>
        <h1 className="text-3xl font-bold tracking-tight">Administración</h1>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Gestiona cuentas y roles RBAC por separado del catálogo extensible de familias, normas, apartados e ítems.
        </p>
      </header>

      {/* Tarjetas resumen */}
      <div className="grid gap-4 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => setActiveTab('users')}
          className={`rounded-xl border bg-card p-4 text-left transition-all ${
            activeTab === 'users'
              ? 'border-brand-600 ring-2 ring-brand-100 dark:ring-brand-950'
              : 'hover:border-brand-300'
          }`}
        >
          <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400">
            <span>Usuarios registrados</span>
            <Users className="h-4 w-4 text-brand-700" aria-hidden="true" />
          </div>
          <p className="mt-1 text-2xl font-bold">{users.length}</p>
          <p className="text-xs text-gray-500">Admin, Evaluador y Consultor</p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('catalog')}
          className={`rounded-xl border bg-card p-4 text-left transition-all ${
            activeTab === 'catalog'
              ? 'border-brand-600 ring-2 ring-brand-100 dark:ring-brand-950'
              : 'hover:border-brand-300'
          }`}
        >
          <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400">
            <span>Familias de normas</span>
            <Layers className="h-4 w-4 text-brand-700" aria-hidden="true" />
          </div>
          <p className="mt-1 text-2xl font-bold">{families.length}</p>
          <p className="text-xs text-gray-500">Modelo extensible sin tocar código</p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('catalog')}
          className="rounded-xl border bg-card p-4 text-left transition-all hover:border-brand-300"
        >
          <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400">
            <span>Normas e ítems</span>
            <BookOpen className="h-4 w-4 text-brand-700" aria-hidden="true" />
          </div>
          <p className="mt-1 text-2xl font-bold">{totalStandards} normas</p>
          <p className="text-xs text-gray-500">{totalItems} ítems de verificación</p>
        </button>
      </div>

      {/* Pestañas principales */}
      <div role="tablist" aria-label="Secciones de administración" className="flex gap-2 border-b dark:border-gray-800">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'users'}
          onClick={() => setActiveTab('users')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
            activeTab === 'users'
              ? 'border-brand-700 text-brand-800 dark:text-brand-200'
              : 'border-transparent text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'
          }`}
        >
          <Users className="h-4 w-4" aria-hidden="true" /> Usuarios y roles ({users.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'catalog'}
          onClick={() => setActiveTab('catalog')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
            activeTab === 'catalog'
              ? 'border-brand-700 text-brand-800 dark:text-brand-200'
              : 'border-transparent text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'
          }`}
        >
          <Layers className="h-4 w-4" aria-hidden="true" /> Familias y normas ({totalStandards})
        </button>
      </div>

      {/* TAB 1: USUARIOS */}
      {activeTab === 'users' && (
        <section className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 flex-wrap items-center gap-2">
              <div className="relative w-full sm:max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-gray-400" aria-hidden="true" />
                <input
                  type="search"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Buscar por nombre o correo..."
                  className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-brand-600 focus:outline-none dark:border-gray-700 dark:bg-gray-900"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(['ALL', 'ADMIN', 'EVALUATOR', 'CONSULTANT'] as const).map((roleKey) => (
                  <button
                    key={roleKey}
                    type="button"
                    onClick={() => setRoleFilter(roleKey)}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                      roleFilter === roleKey
                        ? 'border-brand-700 bg-brand-700 text-white'
                        : 'border-gray-200 bg-white text-gray-600 hover:border-brand-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300'
                    }`}
                  >
                    {roleKey === 'ALL' ? 'Todos' : ROLE_META[roleKey].label.split(' ')[0]} ({roleCounts[roleKey]})
                  </button>
                ))}
              </div>
            </div>

            <Button type="button" onClick={() => setShowNewUser((prev) => !prev)}>
              <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
              {showNewUser ? 'Cerrar formulario' : 'Nuevo usuario'}
            </Button>
          </div>

          {showNewUser && (
            <Card className="border-brand-200 bg-brand-50/30 dark:border-brand-900 dark:bg-brand-950/20">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Registrar nuevo usuario</CardTitle>
                <CardDescription>
                  Usa una contraseña propia de al menos 10 caracteres (se guarda cifrada con bcrypt).
                </CardDescription>
              </CardHeader>
              <CardContent>
                <UserFormFields
                  actorId={actorId}
                  onSuccess={() => {
                    setShowNewUser(false);
                    setRoleFilter('ALL');
                  }}
                />
              </CardContent>
            </Card>
          )}

          <Card>
            <CardContent className="p-0">
              {filteredUsers.length === 0 ? (
                <p className="p-6 text-center text-sm text-gray-500">
                  No se encontraron usuarios con ese filtro.
                </p>
              ) : (
                <ul className="divide-y dark:divide-gray-800">
                  {filteredUsers.map((account) => {
                    const isExpanded = editingUserId === account.id;
                    const meta = ROLE_META[account.role];
                    return (
                      <li key={account.id} className="p-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="font-semibold text-gray-900 dark:text-gray-100">{account.name}</p>
                              <Badge variant={meta.variant}>{meta.label}</Badge>
                              {account.id === actorId && (
                                <Badge variant="outline" className="text-[11px]">
                                  Tu cuenta
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs font-mono text-gray-500">{account.email}</p>
                            <p className="mt-0.5 text-xs text-gray-500">
                              Evaluaciones asignadas: <strong>{account._count.evaluations}</strong>
                            </p>
                          </div>

                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setEditingUserId(isExpanded ? null : account.id)}
                          >
                            {isExpanded ? (
                              <>
                                Cerrar <ChevronUp className="ml-1 h-4 w-4" aria-hidden="true" />
                              </>
                            ) : (
                              <>
                                Editar <ChevronDown className="ml-1 h-4 w-4" aria-hidden="true" />
                              </>
                            )}
                          </Button>
                        </div>

                        {isExpanded && (
                          <div className="mt-4 rounded-lg bg-gray-50 p-3 dark:bg-gray-900/60">
                            <UserFormFields
                              user={account}
                              actorId={actorId}
                              onSuccess={() => setEditingUserId(null)}
                            />
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </section>
      )}

      {/* TAB 2: FAMILIAS Y NORMAS */}
      {activeTab === 'catalog' && (
        <section className="space-y-5">
          {/* Selector de familia */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              {families.map((family) => {
                const isSelected = activeFamily?.id === family.id;
                return (
                  <button
                    key={family.id}
                    type="button"
                    onClick={() => {
                      setSelectedFamilyId(family.id);
                      setShowEditFamily(false);
                      setShowNewStandard(false);
                      setExpandedStandardId(null);
                    }}
                    className={`rounded-lg border px-3.5 py-2 text-left text-sm transition-all ${
                      isSelected
                        ? 'border-brand-700 bg-brand-50 font-semibold text-brand-900 dark:bg-brand-950 dark:text-brand-100'
                        : 'bg-card text-gray-700 hover:border-brand-300 dark:text-gray-300'
                    }`}
                  >
                    <span className="font-mono text-xs">{family.code}</span>
                    <span className="mx-1.5 text-gray-400">·</span>
                    <span>{family.standards.length} normas</span>
                  </button>
                );
              })}
            </div>

            <Button type="button" onClick={() => setShowNewFamily((prev) => !prev)}>
              <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
              {showNewFamily ? 'Cerrar' : 'Nueva familia'}
            </Button>
          </div>

          {showNewFamily && (
            <Card className="border-brand-200 bg-brand-50/30 dark:border-brand-900 dark:bg-brand-950/20">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Registrar nueva familia de normas</CardTitle>
                <CardDescription>
                  Ejemplo: ISO-9001 o ISO-25010. Aparecerá automáticamente en la Biblioteca.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <AdminForm entity="family" onSuccess={() => setShowNewFamily(false)}>
                  <Field name="code" label="Código" placeholder="Ej. ISO-25010" />
                  <Field name="name" label="Nombre oficial" placeholder="Ej. Familia ISO/IEC 25010" />
                  <Field name="description" label="Descripción" multiline />
                </AdminForm>
              </CardContent>
            </Card>
          )}

          {activeFamily && (
            <>
              <Card>
                <CardHeader>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                      <Badge variant="outline" className="font-mono">
                        {activeFamily.code}
                      </Badge>
                      <CardTitle className="text-xl">{activeFamily.name}</CardTitle>
                      <CardDescription>{activeFamily.description}</CardDescription>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setShowEditFamily((prev) => !prev)}
                      >
                        {showEditFamily ? 'Cerrar edición' : 'Editar familia'}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => setShowNewStandard((prev) => !prev)}
                      >
                        <Plus className="mr-1 h-4 w-4" aria-hidden="true" />
                        {showNewStandard ? 'Cerrar' : 'Nueva norma'}
                      </Button>
                    </div>
                  </div>
                </CardHeader>

                {(showEditFamily || showNewStandard) && (
                  <CardContent className="space-y-4 border-t pt-4 dark:border-gray-800">
                    {showEditFamily && (
                      <div className="space-y-2">
                        <h3 className="text-sm font-semibold">Editar datos de la familia</h3>
                        <AdminForm
                          entity="family"
                          id={activeFamily.id}
                          removable={!activeFamily.standards.length}
                        >
                          <Field name="code" label="Código" value={activeFamily.code} />
                          <Field name="name" label="Nombre" value={activeFamily.name} />
                          <Field name="description" label="Descripción" value={activeFamily.description} multiline />
                        </AdminForm>
                      </div>
                    )}

                    {showNewStandard && (
                      <div className="space-y-2">
                        <h3 className="text-sm font-semibold">Agregar nueva norma a {activeFamily.code}</h3>
                        <StandardFormFields familyId={activeFamily.id} />
                      </div>
                    )}
                  </CardContent>
                )}
              </Card>

              {/* Buscador de normas */}
              <div className="relative max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-gray-400" aria-hidden="true" />
                <input
                  type="search"
                  value={standardSearch}
                  onChange={(e) => setStandardSearch(e.target.value)}
                  placeholder="Buscar norma por código o título..."
                  className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-brand-600 focus:outline-none dark:border-gray-700 dark:bg-gray-900"
                />
              </div>

              {/* Lista de normas */}
              <div className="space-y-3">
                {filteredStandards.length === 0 ? (
                  <p className="rounded-xl border bg-card p-6 text-center text-sm text-gray-500">
                    No hay normas que coincidan con tu búsqueda.
                  </p>
                ) : (
                  filteredStandards.map((standard) => {
                    const isOpen = expandedStandardId === standard.id;
                    const itemsCount = standard.sections.reduce(
                      (acc, sec) => acc + sec.items.length,
                      0
                    );
                    return (
                      <Card key={standard.id}>
                        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded bg-brand-50 px-2 py-0.5 font-mono text-xs font-bold text-brand-800 dark:bg-brand-950 dark:text-brand-200">
                                {standard.code}
                              </span>
                              <Badge variant="outline">Ed. {standard.edition}</Badge>
                              <Badge variant={standard.accessType === 'FREE' ? 'success' : 'secondary'}>
                                {ACCESS_OPTIONS[standard.accessType] ?? standard.accessType}
                              </Badge>
                              {standard._count.evaluations > 0 && (
                                <Badge variant="warning">
                                  {standard._count.evaluations}{' '}
                                  {standard._count.evaluations === 1 ? 'evaluación' : 'evaluaciones'}
                                </Badge>
                              )}
                            </div>
                            <h3 className="font-semibold text-gray-900 dark:text-gray-100">
                              {standard.shortTitle}
                            </h3>
                            <p className="text-xs text-gray-500">
                              {standard.sections.length} apartados · {itemsCount} ítems verificables
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              href={'/normas/' + encodeURIComponent(standard.code)}
                              className="inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-medium hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-900"
                            >
                              Ver ficha <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            </Link>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setExpandedStandardId(isOpen ? null : standard.id)}
                            >
                              {isOpen ? (
                                <>
                                  Cerrar <ChevronUp className="ml-1 h-4 w-4" aria-hidden="true" />
                                </>
                              ) : (
                                <>
                                  Gestionar <ChevronDown className="ml-1 h-4 w-4" aria-hidden="true" />
                                </>
                              )}
                            </Button>
                          </div>
                        </div>

                        {isOpen && (
                          <div className="space-y-4 border-t bg-gray-50/70 p-4 dark:border-gray-800 dark:bg-gray-900/40">
                            <div className="space-y-2">
                              <h4 className="text-sm font-semibold">Ficha técnica de la norma</h4>
                              <StandardFormFields standard={standard} familyId={activeFamily.id} />
                            </div>

                            <div className="space-y-2 border-t pt-4 dark:border-gray-800">
                              <h4 className="text-sm font-semibold">
                                Apartados e ítems del checklist ({standard.sections.length})
                              </h4>
                              {standard._count.evaluations > 0 ? (
                                <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                                  Esta norma ya tiene evaluaciones registradas. Para preservar el historial, crea una nueva edición con otro código si necesitas modificar su checklist.
                                </p>
                              ) : (
                                <div className="space-y-2">
                                  <details className="rounded-lg border bg-white p-3 dark:border-gray-800 dark:bg-gray-950">
                                    <summary className="cursor-pointer text-sm font-semibold text-brand-700 dark:text-brand-300">
                                      + Nuevo apartado
                                    </summary>
                                    <div className="mt-3">
                                      <SectionFormFields standardId={standard.id} />
                                    </div>
                                  </details>

                                  {standard.sections.map((section) => (
                                    <details
                                      key={section.id}
                                      className="rounded-lg border bg-white p-3 dark:border-gray-800 dark:bg-gray-950"
                                    >
                                      <summary className="cursor-pointer text-sm font-semibold">
                                        {section.code} · {section.name}{' '}
                                        <span className="font-normal text-gray-500">
                                          ({section.items.length} ítems)
                                        </span>
                                      </summary>
                                      <div className="mt-3 space-y-3">
                                        <SectionFormFields section={section} standardId={standard.id} />
                                        <details className="rounded-lg border p-2.5 dark:border-gray-800">
                                          <summary className="cursor-pointer text-xs font-semibold text-brand-700 dark:text-brand-300">
                                            + Nuevo ítem en {section.code}
                                          </summary>
                                          <div className="mt-2">
                                            <ItemFormFields sectionId={section.id} />
                                          </div>
                                        </details>
                                        {section.items.map((item) => (
                                          <details
                                            key={item.id}
                                            className="rounded-lg border p-2.5 dark:border-gray-800"
                                          >
                                            <summary className="cursor-pointer text-xs font-medium">
                                              <strong className="font-mono">{item.code}</strong> · {item.statement}
                                            </summary>
                                            <div className="mt-2">
                                              <ItemFormFields item={item} sectionId={section.id} />
                                            </div>
                                          </details>
                                        ))}
                                      </div>
                                    </details>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </Card>
                    );
                  })
                )}
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}
