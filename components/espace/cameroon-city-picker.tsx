"use client";

import { useMemo, useState } from "react";
import { Check, ChevronDown, MapPin } from "lucide-react";

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cameroonCities } from "@/lib/cameroon-cities";

export function CameroonCityPicker({
  value,
  onSelect,
}: {
  value: string;
  onSelect: (city: string, region: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const normalizedSearch = normalize(search.trim());
  const filteredCities = useMemo(
    () =>
      cameroonCities.filter((city) =>
        normalize(`${city.name} ${city.region}`).includes(normalizedSearch),
      ),
    [normalizedSearch],
  );
  const exactCity = cameroonCities.some(
    (city) => normalize(city.name) === normalizedSearch,
  );

  function selectCity(city: string, region: string | null) {
    onSelect(city, region);
    setSearch("");
    setOpen(false);
  }

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (nextOpen) {
          setSearch("");
        }
      }}
    >
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="outline"
            aria-label={value ? `Ville sélectionnée : ${value}` : "Choisir une ville"}
            className="min-h-11 h-auto w-full justify-between whitespace-normal px-3 py-2 text-left font-normal"
          >
            <span className="inline-flex items-center gap-2">
              <MapPin size={16} className="shrink-0 text-[#087a49]" aria-hidden="true" />
              <span className={value ? "text-[#26392d]" : "text-[#727c74]"}>
                {value || "Choisir ou saisir une ville"}
              </span>
            </span>
            <ChevronDown size={16} className="shrink-0 text-[#727c74]" aria-hidden="true" />
          </Button>
        }
      />
      <PopoverContent
        align="start"
        className="w-[var(--anchor-width)] overflow-hidden p-0"
      >
        <Command shouldFilter={false}>
          <CommandInput
            autoFocus
            placeholder="Rechercher une ville ou une région…"
            value={search}
            onValueChange={setSearch}
          />
          <CommandList>
            <CommandEmpty>Aucune localité ne correspond à cette recherche.</CommandEmpty>
            <CommandGroup>
              {filteredCities.map((city) => (
                <CommandItem
                  key={`${city.name}-${city.region}`}
                  value={`${city.name} ${city.region}`}
                  onSelect={() => selectCity(city.name, city.region)}
                >
                  <span>{city.name}</span>
                  <span className="ml-auto text-xs text-[#727c74]">
                    {city.region}
                  </span>
                  {normalize(value) === normalize(city.name) ? (
                    <Check
                      size={15}
                      className="ml-2 text-[#087a49]"
                      aria-hidden="true"
                    />
                  ) : null}
                </CommandItem>
              ))}
              {search.trim() && !exactCity ? (
                <CommandItem
                  value={`ajouter ${search.trim()}`}
                  onSelect={() => selectCity(search.trim(), null)}
                >
                  <span>
                    Ajouter « {search.trim()} » comme ville personnalisée
                  </span>
                </CommandItem>
              ) : null}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("fr");
}
