export type IceBreakerOption = {
  _id: string;
  option: string;
  optionReferralId: string | { _id?: string };
};

export type IceBreakerQuestion = {
  _id: string;
  category?: string;
  question: string;
  options: IceBreakerOption[];
};

export type IceBreakerSet = {
  _id: string;
  set?: string;
  questions: IceBreakerQuestion[];
};

export type IceBreakerSubmitPayload = {
  setId: string;
  questions: Array<{
    questionId: string;
    optionReferralId: string;
  }>;
};
