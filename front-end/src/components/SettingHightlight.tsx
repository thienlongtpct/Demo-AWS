"use client";

import { useState } from "react";
import Modal from "./modal/Modal";
import { Controller, useForm } from "react-hook-form";
import axios, { AxiosError } from "axios";
import { toast } from "sonner";
import { useMutation, useQuery } from "@tanstack/react-query";
import { queryClient } from "@/providers/query.provider";
import { getCookie } from "cookies-next/client";

type Props = {
  jwt: string;
};

const SettingHighlight = ({ jwt }: Props) => {
  const [show, setShow] = useState(false);
  const { control, handleSubmit, reset } = useForm<{ keyword: string }>({
    defaultValues: { keyword: "" },
  });

  const { mutateAsync: deleteKeyword } = useMutation({
    mutationFn: (keyword_id: string) => {
      return axios.delete(
        `${process.env["NEXT_PUBLIC_API_URL"]}/keywords/${keyword_id}?token=${jwt}`
      );
    },
  });

  const addKeyword = async (data: { keyword: string }) => {
    try {
      const res = await axios.post(
        `${process.env["NEXT_PUBLIC_API_URL"]}/keywords/add?token=${jwt}&word=${data.keyword}`
      );
      if (res.status === 200) {
        toast.success(res.data.msg);
        queryClient.invalidateQueries({
          queryKey: ["getKeywords", jwt],
        });
        reset({ keyword: "" });
      }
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

  const handleDeleteKeyword = async (keyword_id: string) => {
    try {
      const res = await deleteKeyword(keyword_id);
      if (res.status === 200) {
        toast.success(res.data.msg);
        queryClient.invalidateQueries({
          queryKey: ["getKeywords", jwt],
        });
      }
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
    <>
      <div
        onClick={() => setShow(!show)}
        className="mb-2 underline cursor-pointer hover:text-green-600 transition-colors duration-200"
      >
        Từ khóa
      </div>
      <Modal
        content={
          <div className="space-y-6">
            <form onSubmit={handleSubmit(addKeyword)}>
              <div className="flex items-center space-x-2">
                <Controller
                  control={control}
                  name="keyword"
                  render={({ field }) => (
                    <input
                      type="text"
                      id="newKeywordInput"
                      placeholder="Nhập từ khóa mới..."
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
                      {...field}
                    />
                  )}
                />
                <button
                  type="submit"
                  id="addKeywordBtn"
                  className="btn-gradient-green text-white px-4 py-2 rounded-lg font-semibold"
                >
                  Thêm
                </button>
              </div>
            </form>

            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-bold text-gray-700 mb-2">
                Danh sách từ khóa hiện tại
              </h4>
              <ul
                id="keywordsList"
                className="space-y-2 max-h-96 overflow-y-auto"
              >
                {keywords?.keywords?.map((keyword: any, index: number) => (
                  <li
                    key={index}
                    className="flex items-center justify-between p-2 bg-white rounded-lg shadow-sm"
                  >
                    <span className="text-gray-800">{keyword?.word ?? ""}</span>
                    <div className="space-x-2">
                      {getCookie("username") !== "admin" &&
                        keyword?.type === "custom" && (
                          <button
                            onClick={() =>
                              handleDeleteKeyword(keyword?.id ?? "")
                            }
                            className="text-red-500 hover:text-red-700 delete-btn"
                            data-index="${index}"
                          >
                            Xoá
                          </button>
                        )}
                      {getCookie("username") === "admin" &&
                        keyword?.type === "admin" && (
                          <button
                            onClick={() =>
                              handleDeleteKeyword(keyword?.id ?? "")
                            }
                            className="text-red-500 hover:text-red-700 delete-btn"
                            data-index="${index}"
                          >
                            Xoá
                          </button>
                        )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        }
        onClose={() => setShow(false)}
        onSubmit={() => {}}
        show={show}
        title={""}
      />
    </>
  );
};

export default SettingHighlight;
