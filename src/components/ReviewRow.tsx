interface ReviewRowProps {
  num: number;
  userAns: string;
  correctAns: string;
}

const ReviewRow = ({ num, userAns, correctAns }: ReviewRowProps) => {
  const isCorrect = userAns === correctAns;
  return (
    <div className={`flex justify-between items-center px-3 py-2 border-b border-gray-100 text-sm ${isCorrect ? 'bg-green-50/50' : 'bg-red-50/50'}`}>
      <span className="font-bold min-w-[30px]">{num}.</span>
      <div className="flex-1 flex justify-end items-center gap-2">
        {isCorrect ? (
          <span className="text-green-700 font-bold">✓ {userAns}</span>
        ) : (
          <>
            <span className="text-red-600 line-through opacity-70">{userAns || '-'}</span>
            <span className="text-green-700 font-bold bg-green-100 px-1.5 py-0.5 rounded text-xs">
              {correctAns}
            </span>
          </>
        )}
      </div>
    </div>
  );
};

export default ReviewRow;
