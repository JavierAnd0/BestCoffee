import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ProductForm } from "@/components/admin/product-form";
import { getAdminProduct } from "@/lib/data/admin";
import { listProductCollections } from "@/lib/data/admin-collections";
import { getCurrentTenant } from "@/lib/data/tenant";
import { ProductCollections } from "@/components/admin/product-collections";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const p = await getAdminProduct(id);
  return { title: p ? `${p.name} · Admin` : "Producto · Admin" };
}

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [product, tenant] = await Promise.all([getAdminProduct(id), getCurrentTenant()]);
  if (!product) notFound();
  // Colecciones: parte del catálogo; sin esa capacidad el bloque no aparece.
  const collections = tenant.features.catalog ? await listProductCollections(product.id) : undefined;

  return (
    <div className="max-w-4xl">
      <Link
        href="/admin/productos"
        className="text-sm text-muted-foreground hover:text-foreground"
      >
        ← Volver a productos
      </Link>
      <h1 className="mt-3 font-display text-2xl font-semibold tracking-tight">
        {product.name}
      </h1>
      <p className="mt-1 text-sm text-muted-foreground mb-8">
        Edita los datos del producto. Si está activo, los cambios se publican en la tienda al guardar.
      </p>
      <ProductForm product={product} />
      {collections !== undefined && <ProductCollections productId={product.id} collections={collections} />}
    </div>
  );
}
