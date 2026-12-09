import { FlowFrame, FlowNav } from "@/components/flow-nav";

export default function TermosPage() {
  return (
    <FlowFrame>
      <FlowNav title="Termos de uso" backHref="/entrar" />
      <p className="lead">O texto dos termos ainda não foi escrito. Nada aqui é um contrato.</p>
    </FlowFrame>
  );
}
