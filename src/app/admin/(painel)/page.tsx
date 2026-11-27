import Link from "next/link";
import { ActionButton } from "@/components/admin/action-button";
import { ShareButton } from "@/components/admin/share-button";
import { ChevronRightIcon, SettingsIcon } from "@/components/icons";
import { Badge, Card, cx } from "@/components/ui";
import { formatBRL } from "@/domain/money";
import { publicUrl } from "@/server/env";
import { getDashboard } from "@/server/services/orders.service";
import { getStoreSettings } from "@/server/services/settings.service";
import { setOrdersOpenAction } from "../actions";

export default async function AdminHomePage() {
  const [d, settings] = await Promise.all([getDashboard(), getStoreSettings()]);

  // Ordem = ordem do trabalho: conferir Pix → comprar → entregar.
  const tasks = [
    {
      href: "/admin/pedidos?filtro=atencao",
      count: d.paymentToConfirm,
      title: "Pix para conferir",
      hint: d.awaitingPayment
        ? `${d.awaitingPayment} aguardando pagamento`
        : "clientes avisaram que pagaram",
      urgent: d.paymentToConfirm > 0,
    },
    {
      href: "/admin/compras",
      count: d.unitsToBuy,
      title: "Peças para comprar",
      hint: "já pagas, separadas por loja",
      urgent: d.unitsToBuy > 0,
    },
    {
      href: "/admin/pedidos?filtro=retirada",
      count: d.readyForPickup,
      title: "Prontos para retirar",
      hint: "aguardando a cliente buscar",
      urgent: false,
    },
  ];

  return (
    <div className="space-y-6">
      <header className="flex items-start justify-between">
        <div>
          <p className="rotulo">Painel</p>
          <h1 className="mt-1 text-[2rem] leading-tight">Olá! 🐼</h1>
        </div>
        <Link
          href="/admin/ajustes"
          aria-label="Ajustes"
          className="text-musgo hover:bg-linho -mr-2 grid size-11 place-items-center rounded-full"
        >
          <SettingsIcon />
        </Link>
      </header>

      <ul className="space-y-3">
        {tasks.map((t) => (
          <li key={t.href}>
            <Link
              href={t.href}
              className={cx(
                "rounded-nuvem flex items-center gap-4 p-5 ring-1 transition-colors",
                t.urgent ? "bg-salvia-50 ring-salvia-200" : "ring-areia/70 bg-white/70",
              )}
            >
              <span
                className={cx(
                  "font-display text-4xl tabular-nums",
                  t.urgent ? "text-pessego" : "text-oliva/40",
                )}
              >
                {t.count}
              </span>
              <span className="flex-1">
                <span className="text-oliva block font-semibold">{t.title}</span>
                <span className="text-musgo block text-sm">{t.hint}</span>
              </span>
              <ChevronRightIcon className="text-musgo" />
            </Link>
          </li>
        ))}
      </ul>

      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-oliva font-semibold">Vitrine</p>
            <p className="text-musgo text-sm">
              {settings.ordersOpen ? "Aceitando pedidos" : "Pedidos encerrados"}
              {settings.ordersOpen && settings.deadline ? ` · ${settings.deadline}` : ""}
            </p>
          </div>
          <Badge tone={settings.ordersOpen ? "salvia" : "pessego"}>
            {settings.ordersOpen ? "Aberta" : "Fechada"}
          </Badge>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <ShareButton
            url={publicUrl("/")}
            text="Novidades fresquinhas na vitrine da Bambuzim 💛🐼"
            label="Divulgar"
            variant="primary"
          />
          <ActionButton
            variant="secondary"
            action={setOrdersOpenAction.bind(null, !settings.ordersOpen)}
            confirm={
              settings.ordersOpen
                ? "Encerrar os pedidos agora? A vitrine continua visível."
                : undefined
            }
          >
            {settings.ordersOpen ? "Encerrar" : "Reabrir"}
          </ActionButton>
        </div>
      </Card>

      <p className="text-musgo text-center text-sm">
        Total recebido em Pix: <b className="text-oliva">{formatBRL(d.paidTotalCents)}</b>
      </p>
    </div>
  );
}
