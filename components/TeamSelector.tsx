import { Team, TeamId } from "@/types";

interface TeamSelectorProps {
  teams: Team[];
  selectedTeams: Set<TeamId>;
  onToggleTeam: (teamId: TeamId) => void;
}

export default function TeamSelector({
  teams,
  selectedTeams,
  onToggleTeam,
}: TeamSelectorProps) {
  return (
    <div className="bg-white rounded-xl shadow-md p-6">
      <h2 className="text-lg font-bold mb-4 text-gray-800">Filter by Team</h2>
      <div className="flex flex-wrap gap-3">
        {teams.map((team) => {
          const isSelected = selectedTeams.has(team.id);
          return (
            <button
              key={team.id}
              onClick={() => onToggleTeam(team.id)}
              className={`px-5 py-2.5 rounded-lg font-semibold transition-all shadow-sm hover:shadow-md ${
                isSelected
                  ? "bg-opacity-90 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200 border-2 border-transparent"
              }`}
              style={{
                backgroundColor: isSelected ? team.color : undefined,
              }}
            >
              {team.name}
            </button>
          );
        })}
      </div>
      <div className="mt-4 flex gap-2">
        <button
          onClick={() => {
            teams.forEach((t) => onToggleTeam(t.id));
          }}
          className="text-sm font-semibold text-gray-600 hover:text-gray-800 underline decoration-2"
        >
          {selectedTeams.size === teams.length ? "Deselect All" : "Select All"}
        </button>
      </div>
    </div>
  );
}

