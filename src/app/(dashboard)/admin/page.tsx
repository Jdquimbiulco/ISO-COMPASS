import Link from 'next/link';
import { loginHref } from '@/lib/login-navigation';
import { AdminForm } from '@/components/admin/admin-form';
import { AdminService } from '@/services/admin.service';
import { AuthService } from '@/services/auth.service';
import { accessLabels, standardGroups } from '@/services/standards.service';

const inputClass = 'mt-1 block w-full rounded-md border bg-background px-3 py-2';
type Data = Awaited<ReturnType<typeof AdminService.getDashboardData>>;
type Standard = NonNullable<Data['selectedStandard']>;
type Section = Standard['sections'][number];
type Item = Section['items'][number];

function Field({ name, label, value, type = 'text', multiline = false, optional = false }: {
  name: string;
  label: string;
  value?: string | number;
  type?: string;
  multiline?: boolean;
  optional?: boolean;
}) {
  return (
    <label className="block text-sm font-medium">
      {label}
      {multiline
        ? <textarea className={inputClass} name={name} defaultValue={value} required={!optional} rows={3} maxLength={4000} />
        : <input className={inputClass} name={name} type={type} defaultValue={value} required={!optional}
            min={type === 'number' ? 0 : undefined} max={type === 'number' ? 9999 : undefined}
            minLength={type === 'password' ? 10 : undefined}
            autoComplete={type === 'password' ? 'new-password' : undefined} />}
    </label>
  );
}

function Select({ name, label, value, options }: { name: string; label: string; value: string; options: Record<string, string> }) {
  return (
    <label className="block text-sm font-medium">
      {label}
      <select name={name} className={inputClass} defaultValue={value} required>
        {Object.entries(options).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
      </select>
    </label>
  );
}

function UserFields({ user, actorId }: { user?: Data['users'][number]; actorId: string }) {
  return (
    <AdminForm entity="user" id={user?.id} removable={user?.id !== actorId && !user?._count.evaluations}>
      <Field name="name" label="Nombre" value={user?.name} />
      <Field name="email" label="Correo" type="email" value={user?.email} />
      <Select name="role" label="Rol" value={user?.role ?? 'EVALUATOR'} options={{ ADMIN: 'Administrador', EVALUATOR: 'Evaluador', CONSULTANT: 'Consultor' }} />
      <Field name="password" label={user ? 'Nueva contraseña (opcional)' : 'Contraseña (mínimo 10 caracteres)'} type="password" optional={Boolean(user)} />
    </AdminForm>
  );
}

function StandardFields({ standard, familyId }: { standard?: Standard; familyId: string }) {
  return (
    <AdminForm entity="standard" id={standard?.id} parent={{ key: 'familyId', value: familyId }} removable={!standard?._count.evaluations}>
      <Field name="code" label="Código" value={standard?.code} />
      <Field name="edition" label="Edición" value={standard?.edition} />
      <Field name="title" label="Título completo" value={standard?.title} />
      <Field name="shortTitle" label="Título corto" value={standard?.shortTitle} />
      <Field name="targetAudience" label="Audiencia" value={standard?.targetAudience} />
      <Select name="category" label="Tipo de documento" value={standard?.category ?? 'GUIDELINES'} options={{
        ...standardGroups, FRAMEWORK: 'Marco y taxonomía', SPECIFICATIONS: 'Especificaciones de perfiles',
      }} />
      <Field name="officialUrl" label="URL oficial" type="url" value={standard?.officialUrl} />
      <Select name="accessType" label="Tipo de acceso" value={standard?.accessType ?? 'ISO_PAID'} options={accessLabels} />
      <Field name="purpose" label="Propósito" value={standard?.purpose} multiline />
      <Field name="introduction" label="Introducción" value={standard?.introduction} multiline />
    </AdminForm>
  );
}

function SectionFields({ standardId, section }: { standardId: string; section?: Section }) {
  return (
    <AdminForm entity="section" id={section?.id} parent={{ key: 'standardId', value: standardId }}>
      <Field name="code" label="Código de apartado" value={section?.code} />
      <Field name="name" label="Nombre" value={section?.name} />
      <Field name="orderIndex" label="Orden" type="number" value={section?.orderIndex ?? 0} />
    </AdminForm>
  );
}

function ItemFields({ sectionId, item }: { sectionId: string; item?: Item }) {
  return (
    <AdminForm entity="item" id={item?.id} parent={{ key: 'sectionId', value: sectionId }}>
      <Field name="code" label="Código de ítem" value={item?.code} />
      <Field name="orderIndex" label="Orden" type="number" value={item?.orderIndex ?? 0} />
      <Field name="statement" label="Práctica a verificar" value={item?.statement} multiline />
      <Field name="expectedDeliverable" label="Evidencia esperada" value={item?.expectedDeliverable} multiline />
      <Field name="targetRole" label="Rol sugerido" value={item?.targetRole} />
    </AdminForm>
  );
}

const detailsClass = 'space-y-3 rounded-lg border p-3 [&>summary]:cursor-pointer [&>summary]:font-semibold';

export default async function AdminPage({ searchParams }: { searchParams: { norma?: string | string[] } }) {
  const user = await AuthService.getAuthenticatedSession();
  if (!user) return <p><Link href={loginHref('/admin')} className="underline">Inicia sesión</Link> para administrar el sistema.</p>;
  if (!AuthService.getPermissions(user.role).canManageUsers) return <p>Esta sección requiere una cuenta administradora.</p>;

  const standardId = typeof searchParams.norma === 'string' ? searchParams.norma : undefined;
  const { users, families, selectedStandard } = await AdminService.getDashboardData(standardId);
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <h1 className="text-2xl font-bold">Administración</h1>
      {standardId && !selectedStandard && <p role="status">La norma solicitada ya no está disponible.</p>}
      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Usuarios</h2>
        <details className={detailsClass}><summary>Nuevo usuario</summary><UserFields actorId={user.id} /></details>
        {users.map((account) => (
          <details className={detailsClass} key={account.id}>
            <summary>{account.name} · {account.role}</summary>
            <UserFields user={account} actorId={user.id} />
          </details>
        ))}
      </section>
      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Familias y normas</h2>
        <details className={detailsClass}>
          <summary>Nueva familia</summary>
          <AdminForm entity="family">
            <Field name="code" label="Código" />
            <Field name="name" label="Nombre" />
            <Field name="description" label="Descripción" multiline />
          </AdminForm>
        </details>
        {families.map((family) => (
          <details className={detailsClass} key={family.id} open={selectedStandard?.familyId === family.id || undefined}>
            <summary>{family.name} · {family.standards.length} normas</summary>
            <details className={detailsClass}>
              <summary>Editar familia</summary>
              <AdminForm entity="family" id={family.id} removable={!family.standards.length}>
                <Field name="code" label="Código" value={family.code} />
                <Field name="name" label="Nombre" value={family.name} />
                <Field name="description" label="Descripción" value={family.description} multiline />
              </AdminForm>
            </details>
            <details className={detailsClass}><summary>Nueva norma</summary><StandardFields familyId={family.id} /></details>
            <ul className="space-y-2">
              {family.standards.map((entry) => (
                <li key={entry.id}>
                  <Link href={'/admin?norma=' + encodeURIComponent(entry.id) + '#editar-norma'}
                    aria-current={entry.id === selectedStandard?.id ? 'page' : undefined} prefetch={false} className="underline">
                    {entry.code} · {entry.shortTitle}
                  </Link>
                </li>
              ))}
            </ul>
            {selectedStandard?.familyId === family.id && (
              <section id="editar-norma" className="space-y-3 scroll-mt-6 rounded-lg border p-3">
                <h3 className="font-semibold">{selectedStandard.code} · {selectedStandard.shortTitle}</h3>
                <StandardFields standard={selectedStandard} familyId={family.id} />
                {selectedStandard._count.evaluations ? (
                  <p className="text-sm">{selectedStandard.sections.length} apartados. Esta norma tiene evaluaciones. Crea una nueva edición para actualizar su checklist.</p>
                ) : (
                  <>
                    <details className={detailsClass}><summary>Nuevo apartado</summary><SectionFields standardId={selectedStandard.id} /></details>
                    {selectedStandard.sections.map((section) => (
                      <details className={detailsClass} key={section.id}>
                        <summary>{section.code} · {section.name}</summary>
                        <SectionFields section={section} standardId={selectedStandard.id} />
                        <details className={detailsClass}><summary>Nuevo ítem</summary><ItemFields sectionId={section.id} /></details>
                        {section.items.map((item) => (
                          <details className={detailsClass} key={item.id}>
                            <summary>{item.code} · {item.statement}</summary>
                            <ItemFields item={item} sectionId={section.id} />
                          </details>
                        ))}
                      </details>
                    ))}
                  </>
                )}
              </section>
            )}
          </details>
        ))}
      </section>
    </div>
  );
}
