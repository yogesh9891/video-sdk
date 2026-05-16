const requiredMatch = (value: string | undefined) => {
  return value == '' || value == undefined || value == null;
};

const arrayMatch = (value: any[]) => {
  return value.length < 1;
};

export {requiredMatch, arrayMatch};
