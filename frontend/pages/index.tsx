import Link from 'next/link';

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      <h1 className="text-3xl font-bold mb-4">Sistema de Gestión TheGamerShop</h1>
      <p className="mb-8">Seleccione un módulo para comenzar:</p>
      <nav className="grid grid-cols-1 gap-3 w-full max-w-md">
        <Link href="/comparador" className="block bg-white p-4 rounded shadow hover:bg-gray-100">
          Módulo Comparador
        </Link>
        <Link href="/presupuestos" className="block bg-white p-4 rounded shadow hover:bg-gray-100">
          Módulo Presupuestos
        </Link>
        <Link href="/stock" className="block bg-white p-4 rounded shadow hover:bg-gray-100">
          Módulo Stock
        </Link>
        <Link href="/pedidos" className="block bg-white p-4 rounded shadow hover:bg-gray-100">
          Módulo Pedidos
        </Link>
        <Link href="/pcpredeterminadas" className="block bg-white p-4 rounded shadow hover:bg-gray-100">
          PCs Predeterminadas
        </Link>
        <Link href="/simulador" className="block bg-white p-4 rounded shadow hover:bg-gray-100">
          Simulador de Cuotas
        </Link>
      </nav>
    </div>
  );
}