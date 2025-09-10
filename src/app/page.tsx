"use client";

import { useState } from "react";
import axios from "axios";

interface Weather {
  dt_txt: string;
  main?: { temp?: number; humidity?: number };
  weather?: { description: string; icon: string }[];
  wind?: { speed?: number };
}

export default function WeatherDashboard() {
  const [city, setCity] = useState("");
  const [currentWeather, setCurrentWeather] = useState<Weather | null>(null);
  const [hourlyWeather, setHourlyWeather] = useState<Weather[]>([]);
  const [dailyWeather, setDailyWeather] = useState<Weather[]>([]);
  const [showDaily, setShowDaily] = useState(false);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [dailyHourlyWeather, setDailyHourlyWeather] = useState<Record<string, Weather[]>>({});
  const [error, setError] = useState("");

  // Function to interpolate hourly data
  const interpolateHourly = (list: Weather[]) => {
    const hourly: Weather[] = [];
    for (let i = 0; i < list.length - 1; i++) {
      const curr = list[i];
      const next = list[i + 1];
      const currTime = new Date(curr.dt_txt).getTime();
      const nextTime = new Date(next.dt_txt).getTime();
      const diffHours = (nextTime - currTime) / (1000 * 60 * 60);

      hourly.push(curr);

      if (diffHours === 3) {
        for (let h = 1; h < 3; h++) {
          const interp: Weather = {
            dt_txt: new Date(currTime + h * 3600 * 1000).toISOString(),
            main: {
              temp: ((curr.main?.temp ?? 0) * (3 - h) + (next.main?.temp ?? 0) * h) / 3,
              humidity: ((curr.main?.humidity ?? 0) * (3 - h) + (next.main?.humidity ?? 0) * h) / 3,
            },
            weather: curr.weather,
            wind: {
              speed: ((curr.wind?.speed ?? 0) * (3 - h) + (next.wind?.speed ?? 0) * h) / 3,
            },
          };
          hourly.push(interp);
        }
      }
    }
    return hourly;
  };

  // Fetch Weather API
  const fetchWeather = async () => {
    try {
      setError("");
      setCurrentWeather(null);
      setHourlyWeather([]);
      setDailyWeather([]);
      setDailyHourlyWeather({});
      setShowDaily(false);
      setSelectedDay(null);

      const response = await axios.get(`/api/weather?city=${city}`);
      if (response.data.error) {
        setError(response.data.error);
        return;
      }

      const list: Weather[] = response.data.list;
      setCurrentWeather(list[0]);

      const hourly = interpolateHourly(list).slice(0, 24);
      setHourlyWeather(hourly);

      const daily = list.filter((_, idx) => idx % 8 === 0).slice(0, 15);
      setDailyWeather(daily);

      const grouped: Record<string, Weather[]> = {};
      list.forEach((item) => {
        const date = item.dt_txt.split(" ")[0];
        if (!grouped[date]) grouped[date] = [];
        grouped[date].push(item);
      });
      setDailyHourlyWeather(grouped);
    } catch (err) {
      setError("❌ Failed to fetch weather data");
    }
  };

  return (
    <div className="p-6 font-sans max-w-6xl mx-auto">
      {/* Title */}
      <h1 className="text-4xl font-extrabold text-center mb-8 bg-gradient-to-r from-blue-500 to-indigo-600 text-transparent bg-clip-text">
        🌤 Weather Dashboard
      </h1>

      {/* Search Bar */}
<div className="flex justify-center mb-6">
  <input
    type="text"
    value={city}
    placeholder="Enter city name..."
    onChange={(e) => setCity(e.target.value)}
    onKeyDown={(e) => {
      if (e.key === "Enter") {
        fetchWeather();
      }
    }}
    className="p-3 w-72 md:w-96 border rounded-l-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
  />
  <button
    onClick={fetchWeather}
    className="bg-blue-600 text-white px-6 rounded-r-lg hover:bg-blue-700 transition cursor-pointer"
  >
    Search
  </button>
</div>


      {error && <p className="text-red-500 text-center">{error}</p>}

      {/* Current Weather */}
      {currentWeather && (
        <div className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-2xl p-6 text-center mb-8 shadow-lg">
          <h2 className="text-2xl font-bold">{city.toUpperCase()}</h2>
          <img
            src={`http://openweathermap.org/img/wn/${currentWeather.weather?.[0]?.icon}@2x.png`}
            alt={currentWeather.weather?.[0]?.description || "weather"}
            className="mx-auto drop-shadow-lg"
          />
          <p className="text-5xl font-extrabold">{currentWeather.main?.temp?.toFixed(1)}°C</p>
          <p className="capitalize text-lg">{currentWeather.weather?.[0]?.description}</p>
          <p>💧 Humidity: {currentWeather.main?.humidity ?? "N/A"}%</p>
          <p>💨 Wind: {currentWeather.wind?.speed ?? "N/A"} m/s</p>
        </div>
      )}

      {/* Today Hourly */}
      {hourlyWeather.length > 0 && (
        <div>
          <h3 className="text-2xl font-semibold mb-3">Today - Next 24 Hours</h3>
          <div className="flex overflow-x-auto gap-4 pb-2">
            {hourlyWeather.map((item, idx) => (
              <div
                key={idx}
                className="bg-white rounded-xl p-4 min-w-[120px] text-center shadow hover:shadow-lg transition"
              >
                <p className="font-medium">
                  {new Date(item.dt_txt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </p>
                <img
                  src={`http://openweathermap.org/img/wn/${item.weather?.[0]?.icon}.png`}
                  alt={item.weather?.[0]?.description || ""}
                  className="mx-auto"
                />
                <p className="font-bold text-lg">{item.main?.temp?.toFixed(1)}°C</p>
                <p className="text-sm text-gray-600 capitalize">{item.weather?.[0]?.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Show Daily Button */}
      {dailyWeather.length > 0 && !showDaily && (
        <div className="text-center mt-8">
          <button
            onClick={() => setShowDaily(true)}
            className="bg-green-600 text-white px-8 py-3 rounded-xl hover:bg-green-700 transition shadow-lg cursor-pointer"
          >
            Show Next 5 Days
          </button>
        </div>
      )}

      {/* Daily Forecast */}
      {showDaily && (
        <div className="mt-8">
          <h3 className="text-2xl font-semibold mb-6">5-Day Forecast</h3>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
            {dailyWeather.map((item, idx) => {
              const date = item.dt_txt.split(" ")[0];
              return (
                <div
                  key={idx}
                  className={`cursor-pointer bg-gradient-to-b from-gray-100 to-gray-200 rounded-xl p-5 text-center shadow hover:scale-105 transition ${
                    selectedDay === date ? "ring-2 ring-blue-500" : ""
                  }`}
                  onClick={() => setSelectedDay(selectedDay === date ? null : date)}
                >
                  <p className="font-semibold">
                    {new Date(item.dt_txt).toLocaleDateString(undefined, {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                    })}
                  </p>
                  <img
                    src={`http://openweathermap.org/img/wn/${item.weather?.[0]?.icon}.png`}
                    alt={item.weather?.[0]?.description || ""}
                    className="mx-auto"
                  />
                  <p className="font-bold text-lg">{item.main?.temp?.toFixed(1)}°C</p>
                  <p className="text-sm capitalize text-gray-700">{item.weather?.[0]?.description}</p>
                </div>
              );
            })}
          </div>

          {/* Expanded Hourly for Selected Day */}
          {selectedDay && dailyHourlyWeather[selectedDay] && (
            <div className="mt-8">
              <h4 className="text-xl font-bold mb-3">
                {new Date(selectedDay).toDateString()} - Hourly Forecast
              </h4>
              <div className="flex overflow-x-auto gap-4 pb-2">
                {interpolateHourly(dailyHourlyWeather[selectedDay]).map((item, idx) => (
                  <div
                    key={idx}
                    className="bg-white rounded-xl p-4 min-w-[120px] text-center shadow hover:shadow-md"
                  >
                    <p className="font-medium">
                      {new Date(item.dt_txt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </p>
                    <img
                      src={`http://openweathermap.org/img/wn/${item.weather?.[0]?.icon}.png`}
                      alt={item.weather?.[0]?.description || ""}
                      className="mx-auto"
                    />
                    <p className="font-bold text-lg">{item.main?.temp?.toFixed(1)}°C</p>
                    <p className="text-sm text-gray-600 capitalize">{item.weather?.[0]?.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
