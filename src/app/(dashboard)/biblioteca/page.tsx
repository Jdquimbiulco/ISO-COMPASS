import { StandardsService } from '@/services/standards.service';
import { BibliotecaWorkspace } from '@/components/biblioteca/biblioteca-workspace';
import { Badge } from '@/components/ui/badge';

export const dynamic = 'force-dynamic';

export default async function BibliotecaPage() {
  const standards = await StandardsService.getAllStandards();

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <Badge variant="outline" className="text-xs">
              Libro Digital Navegable
            </Badge>
            <Badge variant="success" className="text-xs">
              13 Partes Oficiales
            </Badge>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-100">
            M1 &amp; M2. Biblioteca Digital de la Familia ISO/IEC 29110
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Catálogo interactivo organizado por capítulos, mapa visual de la familia y buscador por
            palabra clave para Entidades Muy Pequeñas (VSEs).
          </p>
        </div>
      </div>

      <BibliotecaWorkspace standards={standards} />
    </div>
  );
}
