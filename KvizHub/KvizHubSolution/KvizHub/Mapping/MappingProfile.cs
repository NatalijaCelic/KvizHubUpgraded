using AutoMapper;
using KvizHub.Domain;
using KvizHub.Dtos.Quiz;
using KvizHub.Dtos.Users;

namespace KvizHub.Mapping
{
	public class MappingProfile : Profile
	{
		public MappingProfile()
		{
			CreateMap<Quiz, QuizListDto>()
				.ForMember(d => d.QuestionCount, m => m.MapFrom(s => s.Questions.Count));
			CreateMap<User, MeDto>();
		}
	}
}