import { FlowFrame, FlowNav } from "@/components/flow-nav";

export default function PrivacidadePage() {
  return (
    <FlowFrame>
      <FlowNav title="Privacidade" backHref="/entrar" />
      <p className="lead">
        Por enquanto o login pede só o e-mail, ou o nome, e-mail e foto que o Google devolver. Sem CPF, telefone ou
        cartão. O texto completo ainda não foi escrito.
      </p>
    </FlowFrame>
  );
}
