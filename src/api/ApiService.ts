/* eslint-disable @typescript-eslint/no-explicit-any */

import ApiHelper from './ApiHelper';


// data is a district ID (string or number)
export const getDistrict = (data: string | number) => {
  return ApiHelper.get(`${import.meta.env.VITE_REACT_API_URL}/api/v2/districts/${data}`);
};

export const getTrend = (data: string | number) => {
  return ApiHelper.get(`${import.meta.env.VITE_REACT_API_URL}/api/v2/climate-trend?fid=${data}`);
};
