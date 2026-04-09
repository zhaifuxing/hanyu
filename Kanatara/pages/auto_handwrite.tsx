import React, { useState } from 'react';
import HandwritingPad from '../components/HandwritingPad'; // 引入手写板组件

const AutoHandwrite: React.FC = () => {
  const [showPad, setShowPad] = useState(false);

  return (
    <div style={{ padding: '20px' }}>
      <button onClick={() => setShowPad(true)}>
        打开手写板挂件
      </button>

      {/* 手写板挂件 */}
      <HandwritingPad
        visible={showPad}
        onClose={() => setShowPad(false)}
      />
      
      {/* 其他原有内容... */}
    </div>
  );
};

export default AutoHandwrite;