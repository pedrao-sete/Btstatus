import Link from "next/link";
import { FlowFrame, FlowNav } from "@/components/flow-nav";
import { APP_NAME } from "@/lib/brand";

export default function TermosPage() {
  return (
    <FlowFrame>
      <FlowNav title="Termos de uso" backHref="/entrar" />
      <div className="mt-4 flex flex-col gap-3 text-body text-tinta-900">
        <p>
          {APP_NAME} é um app grátis de beach tennis em Santos/SP. Ele mostra o clima dos points, check-in, amigos, placar e ranking.
        </p>
        <p>O uso é por sua conta. O clima vem de uma fonte pública e pode atrasar ou falhar. O veredito ajuda a decidir o play, mas não substitui o que você vê na areia.</p>
        <p>O check-in só vale perto do point, dentro do raio do app. Não use o app pra registrar presença de outra pessoa.</p>
        <p>Apelido, boneco, amizades e placares ficam visíveis pra quem usa o app. Não publique dado de outra pessoa sem ela saber.</p>
        <p>O app pode mudar ou sair do ar. Estes termos valem enquanto você usar o serviço.</p>
        <Link className="lnk" href="/privacidade">
          Política de privacidade
        </Link>
      </div>
    </FlowFrame>
  );
}
