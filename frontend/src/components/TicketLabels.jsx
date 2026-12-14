import { CircleCheck, CircleDashed, CircleDot } from "lucide-react";

export function Status({ value }) {
  const [Icon, tone] = value === "Cerrado" ? [CircleCheck, "gray"]
    : value === "Abierto" ? [CircleDot, "green"] : [CircleDashed, "blue"];
  return <span className={"label " + tone}><Icon size={13} />{value}</span>;
}

export function Priority({ value }) {
  const tone = { Alta: "red", Media: "amber", Baja: "gray" }[value];
  return <span className={"priority " + tone}><i />{value}</span>;
}

export function Feedback({ error, retry }) {
  return error
    ? <div role="alert" className="empty">{error} <button className="secondary" onClick={retry}>Volver a intentar</button></div>
    : <p className="empty" role="status">Cargando…</p>;
}
