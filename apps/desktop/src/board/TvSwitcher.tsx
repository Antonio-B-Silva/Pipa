import { TeamSwitcher } from "@antoniobsilva/ui";
import { MODE, modeOf } from "../rules";
import { ADD, go, type Pipa, type Shell, tvOf } from "../state";
import { stateOf, TV } from "../tv";

/** Which TV the whole board is about. */
export function TvSwitcher({ p, shell, narrow }: { p: Pipa; shell: Shell; narrow: boolean }) {
  const tvs = p.news?.tvs ?? [];
  const inTvs = shell.page === "tvs";
  const all = { id: "", name: "Todas as TVs", subtitle: `${tvs.length} vinculadas`, initials: String(tvs.length) };
  return (
    <TeamSwitcher
      teams={[
        ...(tvs.length > 1 ? [all] : []),
        ...tvs.map((tv) => ({ id: tv, name: tv, subtitle: MODE[modeOf(p.settings, tv)].name, badge: TV[stateOf(p.news, tv, p.at)].label })),
      ]}
      activeTeamId={tvOf(shell)}
      onSelectTeam={(tv) => window.pipa.save(inTvs ? { tv, sub: tv } : { tv })}
      label="TVs e monitores" actionLabel="Adicionar TV" onAction={() => go("tvs", ADD)}
      // Collapsed, only the initials fit.
      className={narrow ? "justify-center px-0 [&>div]:hidden [&>svg]:hidden" : ""}
    />
  );
}
