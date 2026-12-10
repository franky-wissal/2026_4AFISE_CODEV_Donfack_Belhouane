import { describe, it, expect } from "vitest";

import { describeArrival, formatClock } from "@/phaser/hud";
import type { WalkerArrival, WalkerKind } from "@/phaser/types";

function arrival(kind: WalkerKind, roomNumber = "204"): WalkerArrival {
  return { kind, roomId: "room-1", roomNumber, label: "Fatou Diallo" };
}

describe("formatClock", () => {
  it("formats minutes since midnight as HH:MM", () => {
    expect(formatClock(0)).toBe("00:00");
    expect(formatClock(9 * 60 + 4)).toBe("09:04");
    expect(formatClock(23 * 60 + 59)).toBe("23:59");
  });

  it("wraps past a full day and guards against negatives", () => {
    expect(formatClock(1440)).toBe("00:00");
    expect(formatClock(1440 + 65)).toBe("01:05");
    expect(formatClock(-1)).toBe("23:59");
  });
});

describe("describeArrival", () => {
  it("names the room for guests, housekeepers and maintenance", () => {
    expect(describeArrival(arrival("guest"))).toBe("Fatou Diallo rejoint la chambre 204");
    expect(describeArrival(arrival("housekeeper"))).toBe(
      "Fatou Diallo remet la chambre 204 à neuf",
    );
    expect(describeArrival(arrival("maintenance"))).toBe(
      "Fatou Diallo intervient en chambre 204",
    );
  });

  it("describes lobby and back-of-house staff without a room", () => {
    expect(describeArrival(arrival("receptionist"))).toBe("Fatou Diallo est à la réception");
    expect(describeArrival(arrival("waiter"))).toBe("Fatou Diallo sert en salle");
    expect(describeArrival(arrival("chef"))).toBe("Fatou Diallo est en cuisine");
  });
});
