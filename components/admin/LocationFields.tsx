"use client";

import { useEffect, useState } from "react";
import { Globe, MapPin } from "lucide-react";

const COUNTRIES_API = "https://countriesnow.space/api/v0.1/countries/positions";
const STATES_API = "https://countriesnow.space/api/v0.1/countries/states";
const CITIES_API = "https://countriesnow.space/api/v0.1/countries/state/cities";

export type LocationValue = {
  country: string;
  state: string;
  city: string;
  address: string;
};

type Props = {
  value: LocationValue;
  onChange: (value: LocationValue) => void;
};

export default function LocationFields({ value, onChange }: Props) {
  const [countries, setCountries] = useState<string[]>([]);
  const [states, setStates] = useState<string[]>([]);
  const [cities, setCities] = useState<string[]>([]);

  const [loadingCountries, setLoadingCountries] = useState(false);
  const [loadingStates, setLoadingStates] = useState(false);
  const [loadingCities, setLoadingCities] = useState(false);

  const [countriesFailed, setCountriesFailed] = useState(false);
  const [statesFailed, setStatesFailed] = useState(false);
  const [citiesFailed, setCitiesFailed] = useState(false);

  // Load countries on mount
  useEffect(() => {
    let active = true;
    setLoadingCountries(true);
    setCountriesFailed(false);

    fetch(COUNTRIES_API)
      .then((res) => res.json())
      .then((json) => {
        if (!active) return;
        if (!json?.error && Array.isArray(json?.data)) {
          const names = json.data
            .map((item: { name?: string }) => item.name)
            .filter((n: unknown): n is string => typeof n === "string" && n.trim().length > 0)
            .sort((a: string, b: string) => a.localeCompare(b));
          setCountries(names);
        } else {
          setCountriesFailed(true);
        }
      })
      .catch(() => {
        if (active) setCountriesFailed(true);
      })
      .finally(() => {
        if (active) setLoadingCountries(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Load states when country changes
  useEffect(() => {
    if (!value.country) {
      setStates([]);
      setCities([]);
      return;
    }

    let active = true;
    setLoadingStates(true);
    setStatesFailed(false);

    fetch(STATES_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ country: value.country }),
    })
      .then((res) => res.json())
      .then((json) => {
        if (!active) return;
        if (!json?.error && Array.isArray(json?.data?.states)) {
          const names = json.data.states
            .map((s: { name?: string }) => s.name)
            .filter((n: unknown): n is string => typeof n === "string" && n.trim().length > 0)
            .sort((a: string, b: string) => a.localeCompare(b));
          setStates(names);
        } else {
          setStates([]);
          setStatesFailed(true);
        }
      })
      .catch(() => {
        if (active) {
          setStates([]);
          setStatesFailed(true);
        }
      })
      .finally(() => {
        if (active) setLoadingStates(false);
      });

    return () => {
      active = false;
    };
  }, [value.country]);

  // Load cities when state changes
  useEffect(() => {
    if (!value.country || !value.state) {
      setCities([]);
      return;
    }

    let active = true;
    setLoadingCities(true);
    setCitiesFailed(false);

    fetch(CITIES_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ country: value.country, state: value.state }),
    })
      .then((res) => res.json())
      .then((json) => {
        if (!active) return;
        if (!json?.error && Array.isArray(json?.data)) {
          const names = json.data
            .filter((n: unknown): n is string => typeof n === "string" && n.trim().length > 0)
            .sort((a: string, b: string) => a.localeCompare(b));
          setCities(names);
        } else {
          setCities([]);
          setCitiesFailed(true);
        }
      })
      .catch(() => {
        if (active) {
          setCities([]);
          setCitiesFailed(true);
        }
      })
      .finally(() => {
        if (active) setLoadingCities(false);
      });

    return () => {
      active = false;
    };
  }, [value.country, value.state]);

  const handleCountryChange = (country: string) => {
    onChange({ ...value, country, state: "", city: "" });
  };

  const handleStateChange = (state: string) => {
    onChange({ ...value, state, city: "" });
  };

  const handleCityChange = (city: string) => {
    onChange({ ...value, city });
  };

  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <h2 className="text-lg font-semibold text-gray-900 mb-6 pb-4 border-b">
        Location & Address
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Country */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4" />
              Country
            </div>
          </label>
          {countriesFailed ? (
            <input
              type="text"
              value={value.country}
              onChange={(e) => handleCountryChange(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              placeholder="Enter country"
            />
          ) : (
            <select
              value={value.country}
              onChange={(e) => handleCountryChange(e.target.value)}
              disabled={loadingCountries}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none disabled:bg-gray-50"
            >
              <option value="">
                {loadingCountries ? "Loading countries..." : "Select country"}
              </option>
              {value.country && !countries.includes(value.country) && (
                <option value={value.country}>{value.country}</option>
              )}
              {countries.map((country) => (
                <option key={country} value={country}>
                  {country}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* State */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            State / Province
          </label>
          {statesFailed || (value.country && !loadingStates && states.length === 0) ? (
            <input
              type="text"
              value={value.state}
              onChange={(e) => handleStateChange(e.target.value)}
              disabled={!value.country}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none disabled:bg-gray-50"
              placeholder={value.country ? "Enter state" : "Select country first"}
            />
          ) : (
            <select
              value={value.state}
              onChange={(e) => handleStateChange(e.target.value)}
              disabled={!value.country || loadingStates}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none disabled:bg-gray-50"
            >
              <option value="">
                {!value.country
                  ? "Select country first"
                  : loadingStates
                    ? "Loading states..."
                    : "Select state"}
              </option>
              {value.state && !states.includes(value.state) && (
                <option value={value.state}>{value.state}</option>
              )}
              {states.map((state) => (
                <option key={state} value={state}>
                  {state}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* City */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            City
          </label>
          {citiesFailed || (value.state && !loadingCities && cities.length === 0) ? (
            <input
              type="text"
              value={value.city}
              onChange={(e) => handleCityChange(e.target.value)}
              disabled={!value.state}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none disabled:bg-gray-50"
              placeholder={value.state ? "Enter city" : "Select state first"}
            />
          ) : (
            <select
              value={value.city}
              onChange={(e) => handleCityChange(e.target.value)}
              disabled={!value.state || loadingCities}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none disabled:bg-gray-50"
            >
              <option value="">
                {!value.state
                  ? "Select state first"
                  : loadingCities
                    ? "Loading cities..."
                    : "Select city"}
              </option>
              {value.city && !cities.includes(value.city) && (
                <option value={value.city}>{value.city}</option>
              )}
              {cities.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Full Address (manual input) */}
      <div className="mt-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4" />
            Full Address
          </div>
        </label>
        <textarea
          value={value.address}
          onChange={(e) => onChange({ ...value, address: e.target.value })}
          rows={3}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
          placeholder="Enter street address, building, landmark, postal code..."
        />
      </div>
    </div>
  );
}
