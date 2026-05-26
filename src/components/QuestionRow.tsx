interface QuestionRowProps {
  num: number;
  val: string;
  onChange: (v: string) => void;
}

const QuestionRow = ({ num, val, onChange }: QuestionRowProps) => (
  <div className="flex items-center gap-3 mb-1.5 py-1">
    <span className="min-w-[35px] font-bold text-sm">{num}.</span>
    {['A', 'B', 'C', 'D'].map(choice => (
      <label key={choice} className="cursor-pointer flex items-center gap-1 text-sm select-none">
        <input 
          type="radio" 
          name={`q-${num}`} 
          checked={val === choice} 
          onChange={() => onChange(choice)} 
          className="accent-black w-4 h-4 cursor-pointer" 
        />
        {choice}
      </label>
    ))}
  </div>
);

export default QuestionRow;
