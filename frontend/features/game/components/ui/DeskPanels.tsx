"use client";

import { formatMoneyFromCents } from "@/lib/utils/format";
import { PREFERENCE_LABEL, PROFILE_LABEL } from "../../sim/content";
import { invoiceFor, nightPrice, roomRefusal, roomSoonReady } from "../../sim/desk";
import { ROOM_PRICE, RULES } from "../../sim/rules";
import { roomTraits } from "../../sim/state";
import type { Room } from "../../sim/types";
import { useGameState, useGameStore } from "../../state/GameStoreContext";
import { ChoiceList } from "./ChoiceList";
import { KeyCap } from "./KeyCap";

export const STATUS_LABEL: Record<Room["status"], string> = {
  VACANT: "Disponible",
  RESERVED: "Réservée",
  OCCUPIED: "Occupée",
  DIRTY: "Sale",
  CLEANING: "Ménage en cours",
  OUT_OF_ORDER: "Travaux",
};

export const STATUS_COLOR: Record<Room["status"], string> = {
  VACANT: "bg-[#5fbf6a]",
  RESERVED: "bg-[#d6ab52]",
  OCCUPIED: "bg-[#c43c3c]",
  DIRTY: "bg-[#b07a2e]",
  CLEANING: "bg-[#4f7fc4]",
  OUT_OF_ORDER: "bg-[#8d8d96]",
};

function Scrim({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center p-6">
      <div className="gui-scrim animate-gui-fade" aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className="animate-gui-pop relative flex w-full justify-center"
      >
        {children}
      </div>
    </div>
  );
}

/** Check-in at the desk: the reservation and the free rooms, in the ledger. */
export function DeskPanel({ guestId }: { guestId: string }) {
  const store = useGameStore();
  const sim = useGameState((s) => s.sim);
  const guest = sim.guests[guestId];
  if (!guest) return null;
  const booking = guest.reservationId ? sim.reservations[guest.reservationId] : undefined;
  const rooms = sim.roomOrder.map((id) => sim.rooms[id]).filter((r): r is Room => Boolean(r));
  const anyFree = rooms.some((r) => roomRefusal(sim, r, guest) === null);
  const soon = !anyFree && roomSoonReady(sim);
  const booked = booking !== undefined && !booking.walkIn;
  const held = booking?.roomId ? sim.rooms[booking.roomId] : undefined;

  return (
    <Scrim label={`Enregistrement de ${guest.name}`}>
      <div className="gui-ledger w-full max-w-3xl p-3">
        <div className="grid gap-1 bg-parchment text-sepia shadow-[inset_0_0_24px_rgb(140_100_50/0.3)] sm:grid-cols-2">
          <div className="border-r-2 border-dashed border-sepia/20 p-5">
            <p className="text-sm uppercase tracking-widest text-wine">Registre — arrivée</p>
            <h2 className="mt-1 font-title text-sm leading-6 text-wine">{guest.name}</h2>
            <dl className="mt-3 space-y-1 text-lg leading-6">
              <div className="flex justify-between gap-2">
                <dt>Profil</dt>
                <dd>{PROFILE_LABEL[guest.profile]}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>Réservation</dt>
                <dd>
                  {booking && !booking.walkIn ? `n° ${booking.id.slice(1)}` : "Sans réservation"}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>Séjour</dt>
                <dd>
                  {guest.nights} nuit{guest.nights > 1 ? "s" : ""} ·{" "}
                  {RULES.rooms.label[guest.roomType]}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>Tarif</dt>
                <dd>{formatMoneyFromCents(ROOM_PRICE(guest.roomType))} / nuit</dd>
              </div>
              {held ? (
                <div className="flex justify-between gap-2 text-teal">
                  <dt>Préparée</dt>
                  <dd>Chambre {held.number} ✓</dd>
                </div>
              ) : null}
              <div className="flex justify-between gap-2">
                <dt>Souhait</dt>
                <dd className="text-right">
                  {guest.preferences.length
                    ? guest.preferences.map((p) => PREFERENCE_LABEL[p]).join(", ")
                    : "Aucun"}
                </dd>
              </div>
            </dl>
          </div>
          <div className="p-5">
            <p className="text-base text-sepia/70">Proposer une chambre propre et libre :</p>
            <div className="mt-3 [&_.gui-button]:text-base">
              <ChoiceList
                label="Chambres"
                items={[
                  ...rooms.map((room) => {
                    const refusal = roomRefusal(sim, room, guest);
                    const match = guest.preferences.some((p) => roomTraits(room.id).includes(p));
                    const type =
                      room.type !== "STANDARD" ? ` · ${RULES.rooms.label[room.type]}` : "";
                    const cheaper =
                      nightPrice(guest, room) < ROOM_PRICE(guest.roomType)
                        ? ` · ${formatMoneyFromCents(nightPrice(guest, room))}`
                        : "";
                    return {
                      key: room.id,
                      disabled: refusal !== null,
                      hint:
                        refusal ??
                        `${held?.id === room.id ? "✓ préparée" : match ? "★ souhait" : STATUS_LABEL[room.status]}${type}${cheaper}`,
                      label: (
                        <span className="flex items-center gap-2">
                          <span
                            aria-hidden="true"
                            className={`size-2.5 ${STATUS_COLOR[room.status]}`}
                          />
                          Chambre {room.number}
                        </span>
                      ),
                      onChoose: () => store.actions.chooseRoom(guest.id, room.id),
                    };
                  }),
                  ...(soon
                    ? [
                        {
                          key: "lounge-discount",
                          label: `Patienter au salon (−${Math.round(RULES.lateRoomDiscount * 100)} %)`,
                          hint: booked ? "chambre réservée pas prête" : "une chambre se libère",
                          onChoose: () => store.actions.sendToLounge(guest.id, true),
                        },
                        {
                          key: "lounge",
                          label: "Patienter au salon",
                          hint: "sans geste commercial",
                          onChoose: () => store.actions.sendToLounge(guest.id, false),
                        },
                      ]
                    : []),
                  ...(anyFree
                    ? []
                    : [
                        {
                          key: "refuse",
                          label: booked
                            ? `S'excuser et dédommager (${formatMoneyFromCents(RULES.costs.compensation)})`
                            : "Aucune chambre prête : s'excuser",
                          onChoose: () => store.actions.refuseAtDesk(guest.id),
                        },
                      ]),
                ]}
              />
            </div>
            <p className="mt-4 flex items-center gap-2 text-sm text-sepia/70">
              <KeyCap>E</KeyCap> choisir · <KeyCap>Échap</KeyCap> plus tard
            </p>
          </div>
        </div>
      </div>
    </Scrim>
  );
}

/** Check-out at the desk: the bill and the payment. */
export function InvoicePanel({ guestId }: { guestId: string }) {
  const store = useGameStore();
  const sim = useGameState((s) => s.sim);
  const guest = sim.guests[guestId];
  if (!guest) return null;
  const bill = invoiceFor(sim, { ...guest, discount: Math.max(0, guest.discount) });
  return (
    <Scrim label={`Facture de ${guest.name}`}>
      <div className="gui-paper w-full max-w-md p-6">
        <p className="text-sm uppercase tracking-widest text-wine">
          Facture — chambre {guest.roomId}
        </p>
        <h2 className="mt-1 font-title text-sm leading-6 text-wine">{guest.name}</h2>
        <table className="mt-3 w-full text-lg leading-7">
          <tbody>
            {bill.lines.map((line) => (
              <tr key={line.label}>
                <td>{line.label}</td>
                <td className="text-right">{formatMoneyFromCents(line.amount)}</td>
              </tr>
            ))}
            {bill.discount > 0 ? (
              <tr>
                <td>Geste commercial</td>
                <td className="text-right">−{formatMoneyFromCents(bill.discount)}</td>
              </tr>
            ) : null}
            {bill.tip > 0 ? (
              <tr>
                <td>Pourboire (client ravi)</td>
                <td className="text-right">+{formatMoneyFromCents(bill.tip)}</td>
              </tr>
            ) : null}
            <tr className="border-t-2 border-sepia/30 font-bold">
              <td>Total encaissé</td>
              <td className="text-right">{formatMoneyFromCents(bill.total)}</td>
            </tr>
          </tbody>
        </table>
        <p className="mt-2 text-base text-sepia/70">
          Satisfaction du client : {guest.satisfaction} / 100
        </p>
        <div className="mt-4 [&_.gui-button]:text-base">
          <ChoiceList
            label="Paiement"
            items={[
              {
                key: "pay",
                label: "Encaisser le paiement",
                onChoose: () => store.actions.collectPayment(guest.id),
              },
            ]}
          />
        </div>
        <p className="mt-3 flex items-center gap-2 text-sm text-sepia/70">
          <KeyCap>E</KeyCap> encaisser · <KeyCap>Échap</KeyCap> plus tard
        </p>
      </div>
    </Scrim>
  );
}
