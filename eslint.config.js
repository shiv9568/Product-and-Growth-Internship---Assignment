import ts from 'typescript-eslint'
export default ts.config(...ts.configs.recommended,{
 rules:{'@typescript-eslint/no-explicit-any':'warn','@typescript-eslint/no-unused-vars':['error',{ignoreRestSiblings:true,argsIgnorePattern:'^_'}]}
})
