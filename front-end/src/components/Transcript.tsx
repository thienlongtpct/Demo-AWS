"use client";

import { useEffect, useRef } from "react";

import type { TranscriberData } from "../hooks/useTranscriber";
import { formatAudioTimestamp } from "../utils/AudioUtils";
import { useQuery } from "@tanstack/react-query";
import axios, { AxiosError } from "axios";
import { toast } from "sonner";

interface Props {
  transcribedData: TranscriberData | undefined;
  jwt: string;
}

export default function Transcript({ transcribedData, jwt }: Props) {
  const divRef = useRef<HTMLDivElement>(null);

  const saveBlob = (blob: Blob, filename: string) => {
    if (typeof window === "undefined") return null;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };
  const exportTXT = () => {
    const chunks = transcribedData?.chunks ?? [];
    const text = chunks
      .map((chunk) => chunk.text)
      .join("")
      .trim();

    const blob = new Blob([text], { type: "text/plain" });
    saveBlob(blob, "transcript.txt");
  };
  const exportJSON = () => {
    let jsonData = JSON.stringify(transcribedData?.chunks ?? [], null, 2);

    // post-process the JSON to make it more readable
    const regex = /( {4}"timestamp": )\[\s+(\S+)\s+(\S+)\s+\]/gm;
    jsonData = jsonData.replace(regex, "$1[$2 $3]");

    const blob = new Blob([jsonData], { type: "application/json" });
    saveBlob(blob, "transcript.json");
  };

  // Scroll to the bottom when the component updates
  useEffect(() => {
    if (divRef.current) {
      const diff = Math.abs(
        divRef.current.offsetHeight +
          divRef.current.scrollTop -
          divRef.current.scrollHeight
      );

      if (diff <= 64) {
        // We're close enough to the bottom, so scroll to the bottom
        divRef.current.scrollTop = divRef.current.scrollHeight;
      }
    }
  });

  const getKeywords = async () => {
    try {
      const res = await axios.get(
        `${process.env["NEXT_PUBLIC_API_URL"]}/keywords?token=${jwt}`
      );
      return res.data;
    } catch (error) {
      if (
        error instanceof AxiosError &&
        typeof error.response?.data?.detail === "string"
      ) {
        toast.error(error.response?.data?.detail);
        return;
      }
    }
  };

  const { data: keywords } = useQuery({
    queryKey: ["getKeywords", jwt],
    queryFn: getKeywords,
    enabled: !!jwt,
  });

  return (
    <div
      ref={divRef}
      className="w-full flex flex-col my-2 p-4 max-h-[20rem] overflow-y-auto"
    >
      {transcribedData?.chunks?.map((chunk, i) => {
        const highlightText = (text: string) => {
          const words =
            keywords?.keywords?.map((keyword: any) => keyword.word) ?? [];
          const regex = new RegExp(`\\b(${words.join("|")})\\b`, "gi");
          return text.replace(
            regex,
            (match) => `<span style="background-color: yellow">${match}</span>`
          );
        };

        return (
          <div
            key={`${i}-${chunk.text}`}
            className="w-full flex flex-row mb-2 bg-white rounded-lg p-4 shadow-xl shadow-black/5 ring-1 ring-slate-700/10"
          >
            <div className="mr-5">
              {formatAudioTimestamp(chunk.timestamp[0])}
            </div>
            <div
              dangerouslySetInnerHTML={{
                __html: highlightText(chunk.text),
              }}
            />
          </div>
        );
      })}
      {transcribedData && !transcribedData.isBusy && (
        <div className="w-full text-right">
          <button
            type="button"
            onClick={exportTXT}
            className="text-white bg-green-500 hover:bg-green-600 focus:ring-4 focus:ring-green-300 font-medium rounded-lg text-sm px-4 py-2 text-center mr-2 dark:bg-green-600 dark:hover:bg-green-700 dark:focus:ring-green-800 inline-flex items-center"
          >
            Xuất file TXT
          </button>
          <button
            type="button"
            onClick={exportJSON}
            className="text-white bg-green-500 hover:bg-green-600 focus:ring-4 focus:ring-green-300 font-medium rounded-lg text-sm px-4 py-2 text-center mr-2 dark:bg-green-600 dark:hover:bg-green-700 dark:focus:ring-green-800 inline-flex items-center"
          >
            Xuất file JSON
          </button>
        </div>
      )}
    </div>
  );
}
