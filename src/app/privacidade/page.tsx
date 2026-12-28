import { FlowFrame, FlowNav } from "@/components/flow-nav";
import { APP_NAME } from "@/lib/brand";
import { COMMUNITY_MIN_SAMPLE } from "@/lib/community";

export default function PrivacidadePage() {
  return (
    <FlowFrame>
      <FlowNav title="Privacidade" backHref="/entrar" />
      <div className="mt-4 flex flex-col gap-3 text-body text-tinta-900">
        <p>
          {APP_NAME} é um app grátis de beach tennis em Santos/SP. Não vendemos dados.
        </p>
        <p>O login é com Google ou e-mail, via Supabase. Do Google podemos receber nome, e-mail e foto. Não pedimos CPF, telefone nem cartão.</p>
        <p>A localização do celular serve só pra validar se você está no raio do check-in. Na hora do check-in, o app também guarda a região aproximada do point mais perto, como o bairro, pra contar onde a galera joga. Não pedimos endereço.</p>
        <p>
          No perfil você pode informar, se quiser: data de nascimento, gênero, categoria de jogo, mão dominante e tipo de quadra. Nada disso é obrigatório e nada disso entra em pontos ou no ranking. A categoria é só a sua autoavaliação.
        </p>
        <p>
          Data de nascimento e gênero ficam só na sua conta. Outra pessoa não vê esses dois campos no seu perfil, e o app não devolve esses dados individuais pra terceiros.
        </p>
        <p>
          A comunidade só vê números somados, como a média de idade de quem informou a data e a região com mais check-ins. Isso só aparece quando há pelo menos {COMMUNITY_MIN_SAMPLE} pessoas ou check-ins na conta. Se a amostra for menor, o app diz que ainda não há dados suficientes.
        </p>
        <p>Check-in, intenção de jogar, amizade, placar e pontos ficam no Supabase quando você está logado, pra funcionar em outro celular.</p>
        <p>Você pode sair da conta nas configurações. Pra apagar a conta, peça pelo mesmo e-mail usado no login.</p>
      </div>
    </FlowFrame>
  );
}
