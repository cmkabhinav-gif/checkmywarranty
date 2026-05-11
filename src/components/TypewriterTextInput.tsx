import React, { useState, useEffect } from 'react';
import { TextInput, TextInputProps, StyleSheet } from 'react-native';

interface TypewriterTextInputProps extends TextInputProps {
  placeholderText: string;
}

export const TypewriterTextInput: React.FC<TypewriterTextInputProps> = ({ 
  placeholderText, 
  style, 
  ...props 
}) => {
  const [displayedPlaceholder, setDisplayedPlaceholder] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [charIndex, setCharIndex] = useState(0);

  useEffect(() => {
    let timer: NodeJS.Timeout;

    const type = () => {
      if (!isDeleting) {
        if (charIndex < placeholderText.length) {
          setDisplayedPlaceholder(prev => prev + placeholderText.charAt(charIndex));
          setCharIndex(prev => prev + 1);
          timer = setTimeout(type, 150);
        } else {
          timer = setTimeout(() => setIsDeleting(true), 2000);
        }
      } else {
        if (charIndex > 0) {
          setDisplayedPlaceholder(prev => prev.slice(0, -1));
          setCharIndex(prev => prev - 1);
          timer = setTimeout(type, 100);
        } else {
          setIsDeleting(false);
          timer = setTimeout(type, 500);
        }
      }
    };

    timer = setTimeout(type, 100);
    return () => clearTimeout(timer);
  }, [charIndex, isDeleting, placeholderText]);

  return (
    <TextInput
      {...props}
      placeholder={displayedPlaceholder}
      placeholderTextColor="#000000" // Black as requested
      style={[styles.input, style]}
    />
  );
};

const styles = StyleSheet.create({
  input: {
    flex: 1,
  },
});
