import Link from "next/link";
import type { Metadata } from "next";
import { TrendingUp, TrendingDown, AlertTriangle, Info, OctagonAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SalesChart } from "@/components/admin/sales-chart";
import {
  getDashboardKpis,
  getDashboardAlerts,
  getRecentOrders,
  getSalesLast14d,
  getAdminBilling,
} from "@/lib/data/admin";
import { CommissionProposalBanner } from "@/components/admin/commission-proposal-banner";
import { formatCop } from "@/lib/format";
import { adminOrderBadge } from "@/lib/order-display";
import { getCurrentTenant } from "@/lib/data/tenant";

export const metadata: Metadata = { title: "Dashboard · Admin" };

/** Mercado de las tiendas: Colombia. */
const TZ = "America/Bogota";


const SEVERITY_ICON = {
  danger: OctagonAlert,
  warning: AlertTriangle,
  info: Info,
};

const SEVERITY_TONE = {
  danger: "text-destructive bg-destructive/5 border-destructive/20",
  warning: "text-amber-700 bg-amber-500/5 border-amber-500/20",
  info: "text-foreground bg-muted border-border",
} as const;

/** Lo que se muestra cuando un bloque no cargó: nunca un $0 ni una lista vacía. */
function LoadError({ what }: { what: string }) {
  return (
    <p role="alert" className="text-sm text-muted-foreground">
      No pudimos cargar {what}.{" "}
      {/* Recarga completa: vuelve a pedir todo el dashboard al servidor. */}
      <a href="/admin" className="font-medium text-foreground underline underline-offset-4">
        Reintentar
      </a>
    </p>
  );
}

export default async function AdminDashboard() {
  const [kpis, alerts, recent, sales, billing, tenant] = await Promise.all([
    getDashboardKpis(),
    getDashboardAlerts(),
    getRecentOrders(),
    getSalesLast14d(),
    getAdminBilling(),
    getCurrentTenant(),
  ]);
  // Se renderiza en el servidor (UTC): sin zona, después de las 7 p. m. en
  // Colombia "Hoy" ya mostraría la fecha de mañana.
  const now = new Date();
  return (
    <div className="space-y-8">
      <header className="flex items-end justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Vista general de {tenant.name} · actualizado a las {now.toLocaleTimeString("es-CO", { hour: "numeric", minute: "2-digit", timeZone: TZ })}
          </p>
        </div>
        <div className="text-xs text-muted-foreground">
          Hoy · {now.toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long", timeZone: TZ })}
        </div>
      </header>

      {billing?.pendingCommission && (
        <CommissionProposalBanner
          currentPct={billing.pendingCommission.currentPct}
          proposedPct={billing.pendingCommission.proposedPct}
        />
      )}

      {kpis === null ? (
        <section className="rounded-lg border border-border bg-background p-5">
          <LoadError what="las cifras de ventas y pedidos" />
        </section>
      ) : (
        <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {kpis.map((k) => (
            <div key={k.label} className="rounded-lg border border-border bg-background p-5">
              <div className="admin-label">
                {k.label}
              </div>
              <div className="mt-2 font-display text-3xl font-semibold tabular-nums tracking-tight">
                {k.value}
              </div>
              <div className="mt-1 flex items-center justify-between text-xs">
                <span className="text-muted-foreground">{k.hint}</span>
                {k.delta && (
                  <span
                    className={
                      "inline-flex items-center gap-0.5 font-medium " +
                      (k.delta.positive ? "text-emerald-700" : "text-destructive")
                    }
                  >
                    {k.delta.positive ? (
                      <TrendingUp className="size-3" />
                    ) : (
                      <TrendingDown className="size-3" />
                    )}
                    {k.delta.value}
                  </span>
                )}
              </div>
            </div>
          ))}
        </section>
      )}

      <section className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-lg border border-border bg-background p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-lg font-semibold">Ventas · últimos 14 días</h2>
            {tenant.features.checkout && (
              <Link
                href="/admin/metricas"
                className="text-xs text-muted-foreground transition-colors hover:text-foreground"
              >
                Ver métricas →
              </Link>
            )}
          </div>
          {sales === null ? <LoadError what="las ventas de los últimos 14 días" /> : <SalesChart data={sales} />}
        </div>

        <div className="rounded-lg border border-border bg-background p-6">
          <h2 className="font-display text-lg font-semibold mb-4">Alertas</h2>
          {alerts === null ? (
            <LoadError what="las alertas" />
          ) : alerts.length === 0 ? (
            <p className="text-sm text-muted-foreground">Sin alertas por ahora.</p>
          ) : (
            <div className="space-y-3">
              {alerts.map((a) => {
                const Icon = SEVERITY_ICON[a.severity];
                return (
                  <article
                    key={a.id}
                    className={"rounded-md border p-3 " + SEVERITY_TONE[a.severity]}
                  >
                    <div className="flex items-start gap-2">
                      <Icon className="size-4 mt-0.5 flex-shrink-0" />
                      <div className="text-xs">
                        <div className="font-medium">{a.title}</div>
                        <div className="opacity-80 mt-0.5">{a.body}</div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section className="rounded-lg border border-border bg-background">
        <div className="flex items-center justify-between p-6 border-b border-border">
          <h2 className="font-display text-lg font-semibold">Pedidos recientes</h2>
          <Button
            variant="outline"
            size="sm"
            render={<Link href="/admin/pedidos">Ver todos →</Link>}
          />
        </div>
        {recent === null ? (
          <div className="px-6 py-5">
            <LoadError what="los pedidos recientes" />
          </div>
        ) : recent.length === 0 ? (
          <p className="px-6 py-5 text-sm text-muted-foreground">Todavía no hay pedidos.</p>
        ) : (
          <div className="divide-y divide-border">
            {recent.map((o) => (
              <Link
                key={o.id}
                href={`/admin/pedidos/${o.id}`}
                className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto_auto_auto] gap-3 items-center px-6 py-4 hover:bg-muted/40 transition-colors"
              >
                <span className="font-medium text-sm">#{o.id}</span>
                <span className="text-sm">{o.customer}</span>
                {(() => {
                  const badge = adminOrderBadge(o);
                  return (
                    <Badge variant="outline" className={badge.tone}>
                      {badge.label}
                    </Badge>
                  );
                })()}
                <span className="text-sm font-semibold tabular-nums">
                  {formatCop(o.totalCents)}
                </span>
                <span className="text-xs text-muted-foreground">{o.createdAt}</span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
